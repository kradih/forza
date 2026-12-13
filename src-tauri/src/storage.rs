use std::{
    collections::BTreeMap,
    ffi::OsString,
    fs::{self, OpenOptions},
    io::{self, Read, Write},
    os::unix::{
        ffi::{OsStrExt, OsStringExt},
        fs::OpenOptionsExt,
    },
    path::{Path, PathBuf},
};
use tempfile::NamedTempFile;

pub struct LinkedFolder {
    config: PathBuf,
}

fn invalid(message: &str) -> io::Error {
    io::Error::new(io::ErrorKind::InvalidInput, message)
}

fn snapshot_name(name: &str) -> bool {
    name.strip_prefix("forza-")
        .and_then(|v| v.strip_suffix(".json"))
        .and_then(|id| uuid::Uuid::try_parse(id).ok().map(|u| u.to_string() == id))
        .unwrap_or(false)
}

// Place the temporary file beside the destination, also on mounted cloud folders.
pub fn replace(path: &Path, data: &[u8]) -> io::Result<()> {
    let parent = path
        .parent()
        .ok_or_else(|| invalid("Falta la carpeta de destino"))?;
    let mut tmp = NamedTempFile::new_in(parent)?;
    tmp.write_all(data)?;
    tmp.as_file().sync_all()?;
    tmp.persist(path).map_err(|e| e.error)?;
    Ok(())
}

impl LinkedFolder {
    pub fn new(app_config_dir: &Path) -> Self {
        Self {
            config: app_config_dir.join("sync-directory"),
        }
    }

    pub fn select(&self, directory: &Path) -> io::Result<String> {
        let path = fs::canonicalize(directory)?;
        if !path.is_dir() {
            return Err(invalid("Selecciona una carpeta"));
        }
        fs::create_dir_all(self.config.parent().unwrap())?;
        replace(&self.config, path.as_os_str().as_bytes())?;
        Ok(label(&path))
    }

    fn selected(&self) -> io::Result<PathBuf> {
        let path = PathBuf::from(OsString::from_vec(fs::read(&self.config)?));
        if !path.is_absolute() {
            return Err(invalid("Vuelve a elegir la carpeta"));
        }
        Ok(path)
    }

    pub fn status(&self) -> io::Result<Option<String>> {
        match self.selected() {
            Ok(dir) => Ok(Some(label(&dir))),
            Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(None),
            Err(e) => Err(e),
        }
    }

    pub fn forget(&self) -> io::Result<()> {
        match fs::remove_file(&self.config) {
            Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(()),
            other => other,
        }
    }

    fn directory(&self) -> io::Result<PathBuf> {
        let path = self.selected()?;
        // Never recreate a disappeared cloud directory or silently follow a new link.
        if fs::canonicalize(&path)? != path || !path.is_dir() {
            return Err(invalid("Comprueba la carpeta vinculada"));
        }
        Ok(path)
    }

    pub fn read(&self) -> io::Result<BTreeMap<String, String>> {
        let mut files = BTreeMap::new();
        for entry in fs::read_dir(self.directory()?)? {
            let item = entry?;
            let Some(name) = item.file_name().to_str().map(str::to_owned) else {
                continue;
            };
            if !snapshot_name(&name) || !item.file_type()?.is_file() {
                continue;
            }
            let mut file = OpenOptions::new()
                .read(true)
                .custom_flags(libc::O_NOFOLLOW)
                .open(item.path())?;
            let mut text = String::new();
            file.read_to_string(&mut text)?;
            files.insert(name, text);
        }
        Ok(files)
    }

    pub fn write(&self, name: &str, data: &str) -> io::Result<()> {
        if !snapshot_name(name) {
            return Err(invalid("Nombre de copia incorrecto"));
        }
        let target = self.directory()?.join(name);
        if target.is_symlink() {
            return Err(invalid("El archivo de destino es un enlace"));
        }
        replace(&target, data.as_bytes())
    }
}

fn label(path: &Path) -> String {
    path.file_name()
        .unwrap_or(path.as_os_str())
        .to_string_lossy()
        .into_owned()
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::os::unix::fs::symlink;

    const FIRST: &str = "forza-11690e39-bde2-467c-9025-802c102a6001.json";
    const SECOND: &str = "forza-8b8730af-1f12-4e16-bd40-4b07d217bf58.json";

    #[test]
    fn survives_restart_and_disconnect_leaves_backups() -> io::Result<()> {
        let config = tempfile::tempdir()?;
        let temp = tempfile::tempdir()?;
        let path = temp.path().join("Sesiones de Andrés");
        fs::create_dir(&path)?;
        let folder = LinkedFolder::new(config.path());
        assert_eq!(folder.status()?, None);
        folder.select(&path)?;
        folder.write(FIRST, "a")?;
        folder.write(SECOND, "b")?;
        folder.write(FIRST, "c")?;
        fs::write(path.join("personal.json"), "d")?;
        let reopened = LinkedFolder::new(config.path());
        assert_eq!(reopened.status()?.as_deref(), Some("Sesiones de Andrés"));
        let files = reopened.read()?;
        assert_eq!(files.len(), 2);
        assert_eq!(files[FIRST], "c");
        assert_eq!(files[SECOND], "b");
        reopened.forget()?;
        assert!(folder.read().is_err());
        assert_eq!(fs::read_to_string(path.join(FIRST))?, "c");
        Ok(())
    }

    #[test]
    fn rejects_other_files_links_and_unmounted_directory() -> io::Result<()> {
        let base = tempfile::tempdir()?;
        let dir = tempfile::tempdir_in(base.path())?;
        let folder = LinkedFolder::new(base.path());
        folder.select(dir.path())?;
        for bad in [
            "../file.json",
            "forza-copia.json",
            "/tmp/file.json",
            &format!("../{FIRST}"),
        ] {
            assert!(folder.write(bad, "x").is_err());
        }
        let other = base.path().join("other");
        fs::write(&other, "original")?;
        symlink(&other, dir.path().join(FIRST))?;
        assert!(folder.read()?.is_empty());
        assert!(folder.write(FIRST, "x").is_err());
        assert_eq!(fs::read_to_string(other)?, "original");
        dir.close()?;
        assert!(folder.write(FIRST, "x").is_err());
        Ok(())
    }
}

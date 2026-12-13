"""Build the bundled Spanish catalogue from the Open Food Facts tab-separated export."""
import gzip
import html
import re
import sys
from pathlib import Path


def gtin(code):
    if not re.fullmatch(r"[0-9]{8}|[0-9]{12,13}", code) or not code.strip("0"):
        return False
    return sum(int(c) * (3 if i % 2 else 1) for i, c in enumerate(reversed(code))) % 10 == 0


def unit(text):
    match = re.search(r"\d\s*(ml|cl|dl|l|litros?|kg|gr?|gramos?)\b", text.lower())
    if match:
        return "ml" if "l" in match[1] else "g"


def product(row):
    code = row["code"]
    if "en:spain" not in row["countries_tags"].split(",") or not gtin(code):
        return
    if row["data_quality_errors_tags"]:
        return
    name = row["product_name"].strip()
    if not name:
        return
    brand = row["brands"].split(",")[0].strip()
    if brand and brand.casefold() not in name.casefold():
        name += " · " + brand
    name = " ".join(html.unescape(name).split())[:120]
    try:
        kcal, protein, carbs, fat = (float(row[f"{k}_100g"]) for k in
                                      ("energy-kcal", "proteins", "carbohydrates", "fat"))
    except ValueError:
        return
    if not (0 <= kcal <= 1000 and all(0 <= n <= 100 for n in (protein, carbs, fat))
            and protein + carbs + fat <= 105):
        return
    # The export combines values per 100 g and 100 ml. Prefer the serving label.
    serving_unit = unit(row["serving_size"])
    measurement = serving_unit or unit(row["quantity"]) or "g"
    try:
        serving = float(row["serving_quantity"]) if serving_unit else 0
    except ValueError:
        serving = 0
    if not 0.01 <= serving <= 5000:
        serving = 0
    numbers = [f"{round(v, 2):g}" for v in (serving, kcal, protein, carbs, fat)]
    return "\t".join((code.zfill(13), name, measurement, *numbers))


def build(source, target):
    products = {}
    with gzip.open(source, "rb") as stream:
        fields = stream.readline().decode().strip().split("\t")
        for line in stream:
            if b"en:spain" not in line:
                continue
            values = line.decode().rstrip("\r\n").split("\t")
            if len(values) != len(fields):
                continue
            result = product(dict(zip(fields, values)))
            if result:
                products[result[:13]] = result
    if not products:
        raise ValueError("No matching products")
    data = "\n".join(products[k] for k in sorted(products)) + "\n"
    target.write_bytes(gzip.compress(data.encode(), compresslevel=9, mtime=0))
    print(f"{len(products):,} products, {target.stat().st_size:,} bytes")


if __name__ == "__main__":
    build(sys.argv[1], Path(__file__).resolve().parents[1] / "public" / "foods-es.bin")

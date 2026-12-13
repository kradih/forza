import { Component, ElementRef, HostListener, inject, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18n } from './i18n';
import { Icon } from './ui';
import { validBarcode } from './model';

@Component({
  selector: 'food-scanner',
  imports: [FormsModule, Icon],
  template: `
    @let ui = i18n.text();
    <video #camera playsinline muted [hidden]="unavailable()"></video>
    <p role="status">{{ unavailable() ? ui.cameraUnavailable : ui.scanHint }}</p>
    <form (ngSubmit)="submit()">
      <label
        >{{ ui.barcode }}
        <input class="text" name="barcode" inputmode="numeric" autocomplete="off" [(ngModel)]="code" />
      </label>
      @if (invalid()) {
        <p role="alert" class="danger">{{ ui.badBarcode }}</p>
      }
      <button type="submit" class="primary wide"><ui-icon name="search" />{{ ui.lookup }}</button>
    </form>
  `,
  styles: `
    video {
      width: 100%;
      max-height: 36dvh;
      border-radius: 12px;
      background: #101012;
    }
    input {
      margin-top: 6px;
    }
  `,
})
export class FoodScanner {
  readonly i18n = inject(I18n);
  readonly found = output<string>();
  private readonly camera = viewChild.required<ElementRef<HTMLVideoElement>>('camera');
  readonly unavailable = signal(false);
  readonly invalid = signal(false);
  code = '';
  private stream?: MediaStream;
  private controls?: { stop(): void };
  private stopped = false;

  async ngAfterViewInit() {
    try {
      const video = this.camera().nativeElement;
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
        audio: false,
      });
      if (this.stopped) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      this.stream = stream;
      video.srcObject = stream;
      await video.play();
      const { barcodeReader } = await import('./barcode');
      if (this.stopped) return;
      this.controls = barcodeReader().scan(
        video,
        (result, _error, controls) => {
          if (result && validBarcode(result.getText())) {
            controls.stop();
            this.found.emit(result.getText());
          }
        },
        (error) => {
          if (error) this.stop();
        },
      );
    } catch {
      this.stop();
    }
  }

  submit() {
    const code = this.code.replace(/[\s-]/g, '');
    this.invalid.set(!validBarcode(code));
    if (!this.invalid()) this.found.emit(code);
  }

  @HostListener('document:visibilitychange')
  onVisibility() {
    if (document.hidden) this.stop();
  }

  ngOnDestroy() {
    this.stop();
  }

  private stop() {
    this.stopped = true;
    this.controls?.stop();
    this.stream?.getTracks().forEach((track) => track.stop());
    this.unavailable.set(true);
  }
}

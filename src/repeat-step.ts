import { Directive, ElementRef, inject, output } from '@angular/core';

@Directive({
  selector: 'button[repeatStep]',
  host: {
    '(pointerdown)': 'start($event)',
    '(pointerup)': 'stop()',
    '(pointerleave)': 'stop()',
    '(pointercancel)': 'stop()',
    '(lostpointercapture)': 'stop()',
    '(window:blur)': 'stop()',
    '(document:visibilitychange)': 'stop()',
    '(click)': 'click($event)',
  },
})
export class RepeatStep {
  readonly repeatStep = output<void>();
  private readonly button = inject(ElementRef<HTMLButtonElement>).nativeElement;
  private timeout?: number;
  private repeated = false;

  start(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || this.button.disabled) return;
    this.stop();
    this.repeated = false;
    let interval = 250;
    const repeat = () => {
      if (this.button.disabled) return;
      this.repeated = true;
      this.repeatStep.emit();
      this.timeout = window.setTimeout(repeat, interval);
      interval = Math.max(100, interval - 25);
    };
    this.timeout = window.setTimeout(repeat, 400);
  }

  click(event: MouseEvent) {
    // Keep keyboard and assistive activation, but don't add a step on release after a hold.
    if (!this.repeated || event.detail === 0) this.repeatStep.emit();
  }

  stop() {
    window.clearTimeout(this.timeout);
  }

  ngOnDestroy() {
    this.stop();
  }
}

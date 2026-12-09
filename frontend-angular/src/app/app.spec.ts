import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('muestra la navegación principal', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const links = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('nav a')).map((a) =>
      a.textContent?.trim() ?? '',
    );
    expect(links).toHaveLength(2);
    expect(links[0]).toContain('Reportar');
    expect(links[1]).toContain('Seguir reporte');
  });

  it('permite cambiar entre tema claro y oscuro', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.theme-toggle');
    expect(button).not.toBeNull();
    button!.click();
    await fixture.whenStable();
    expect(document.documentElement.dataset['theme']).toBe('dark');
    button!.click();
    await fixture.whenStable();
    expect(document.documentElement.dataset['theme']).toBe('light');
  });
});

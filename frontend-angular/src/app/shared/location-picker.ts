import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  afterNextRender,
  effect,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import * as L from 'leaflet';
import { GeoPoint } from '../core/report.models';
import { Icon } from './icon';

/** Plaza de Armas de Trujillo: punto inicial del mapa. */
const TRUJILLO: L.LatLngTuple = [-8.1116, -79.0287];

@Component({
  selector: 'app-location-picker',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="picker-actions">
      <button type="button" class="btn-secondary btn-sm" (click)="useMyLocation()" [disabled]="locating()">
        <app-icon name="locate" />
        {{ locating() ? 'Buscando tu ubicación…' : 'Usar mi ubicación' }}
      </button>
      <span class="picker-hint">o haz clic en el mapa donde ocurre la incidencia</span>
    </div>
    @if (geoError()) {
      <p class="field-error" role="alert">{{ geoError() }}</p>
    }
    @if (accuracyNote()) {
      <p class="help" role="status">{{ accuracyNote() }}</p>
    }
    <div
      #mapEl
      class="map"
      [class.invalid]="invalid()"
      role="application"
      aria-label="Mapa para marcar la ubicación del incidente. Haz clic o arrastra el marcador."
    ></div>
    <p class="picker-coords" aria-live="polite">
      @if (value(); as point) {
        <app-icon name="pin" /> Ubicación marcada: {{ point.latitude.toFixed(5) }}, {{ point.longitude.toFixed(5) }}
      } @else {
        Aún no marcaste la ubicación.
      }
    </p>
  `,
})
export class LocationPicker implements OnDestroy {
  readonly value = model<GeoPoint | null>(null);
  /** Resalta el mapa en rojo cuando el formulario se envió sin ubicación. */
  readonly invalid = input(false);

  protected readonly locating = signal(false);
  protected readonly geoError = signal<string | null>(null);
  protected readonly accuracyNote = signal<string | null>(null);
  private locateAttempt = 0;

  private readonly mapEl = viewChild.required<ElementRef<HTMLDivElement>>('mapEl');
  private map?: L.Map;
  private marker?: L.Marker;

  constructor() {
    afterNextRender(() => this.initMap());

    effect(() => {
      const point = this.value();
      if (this.map && point) {
        this.placeMarker(point);
      }
    });
  }

  protected useMyLocation(): void {
    if (!('geolocation' in navigator)) {
      this.geoError.set('Tu navegador no permite obtener la ubicación. Marca el punto en el mapa.');
      return;
    }
    this.locating.set(true);
    this.geoError.set(null);
    this.accuracyNote.set(null);

    const attempt = ++this.locateAttempt;
    const isCurrent = () => attempt === this.locateAttempt;

    // Algunos navegadores nunca responden si se cierra el aviso de permiso sin elegir.
    const watchdog = setTimeout(() => {
      if (isCurrent() && this.locating()) {
        this.locating.set(false);
        this.geoError.set(
          'El navegador no respondió. Busca el aviso de permiso junto a la barra de direcciones, permite la ubicación e intenta de nuevo, o marca el punto en el mapa.',
        );
      }
    }, 30000);

    const succeed = (position: GeolocationPosition) => {
      clearTimeout(watchdog);
      if (!isCurrent()) return;
      this.locating.set(false);
      this.geoError.set(null);
      const point = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      this.value.set(point);
      const accuracy = position.coords.accuracy;
      this.map?.setView([point.latitude, point.longitude], accuracy <= 100 ? 17 : accuracy <= 1000 ? 15 : 13);
      this.accuracyNote.set(
        accuracy > 200
          ? `Tu ubicación es aproximada (±${Math.round(accuracy)} m). Arrastra el marcador hasta el punto exacto.`
          : null,
      );
    };

    const fail = (error: GeolocationPositionError) => {
      clearTimeout(watchdog);
      if (!isCurrent()) return;
      console.warn('Geolocalización falló', error.code, error.message);
      this.locating.set(false);
      this.geoError.set(this.messageFor(error));
    };

    // Primero la ubicación por red (rápida y suficiente en computadoras); si falla, con GPS.
    navigator.geolocation.getCurrentPosition(
      succeed,
      (error) => {
        if (error.code === error.PERMISSION_DENIED || !isCurrent()) {
          fail(error);
          return;
        }
        navigator.geolocation.getCurrentPosition(succeed, fail, {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        });
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  private messageFor(error: GeolocationPositionError): string {
    switch (error.code) {
      case error.PERMISSION_DENIED:
        return 'El navegador bloqueó tu ubicación. Haz clic en el candado junto a la dirección, permite «Ubicación» e intenta de nuevo. También puedes marcar el punto en el mapa.';
      case error.POSITION_UNAVAILABLE:
        return 'Tu equipo no pudo determinar dónde estás. En Windows revisa Configuración › Privacidad › Ubicación. Mientras tanto, marca el punto en el mapa.';
      default:
        return 'Tardó demasiado en obtener tu ubicación. Intenta de nuevo o marca el punto en el mapa.';
    }
  }

  private initMap(): void {
    const start = this.value();
    this.map = L.map(this.mapEl().nativeElement, { zoomControl: true, scrollWheelZoom: false }).setView(
      start ? [start.latitude, start.longitude] : TRUJILLO,
      start ? 17 : 14,
    );

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(this.map);

    // En una página web la rueda del mouse debe seguir desplazando la página.
    // Solo se acerca el mapa con la rueda después de hacer clic en él.
    this.map.on('click', (event: L.LeafletMouseEvent) => {
      this.map?.scrollWheelZoom.enable();
      this.value.set({ latitude: event.latlng.lat, longitude: event.latlng.lng });
    });
    this.map.on('mouseout blur', () => this.map?.scrollWheelZoom.disable());

    if (start) {
      this.placeMarker(start);
    }
  }

  private placeMarker(point: GeoPoint): void {
    const latLng: L.LatLngTuple = [point.latitude, point.longitude];
    if (!this.marker) {
      this.marker = L.marker(latLng, {
        draggable: true,
        keyboard: true,
        title: 'Ubicación del incidente',
        icon: L.divIcon({ className: 'pin', html: '<span></span>', iconSize: [28, 28], iconAnchor: [14, 28] }),
      }).addTo(this.map!);
      this.marker.on('dragend', () => {
        const p = this.marker!.getLatLng();
        this.value.set({ latitude: p.lat, longitude: p.lng });
      });
    } else {
      this.marker.setLatLng(latLng);
    }
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }
}

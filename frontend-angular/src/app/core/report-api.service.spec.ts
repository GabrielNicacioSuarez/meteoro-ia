import { HttpErrorResponse } from '@angular/common/http';
import { toUserMessage } from './report-api.service';

describe('toUserMessage', () => {
  it('explica la falta de conexión y que el borrador sigue guardado', () => {
    const message = toUserMessage(new HttpErrorResponse({ status: 0 }), 'create');
    expect(message).toContain('borrador');
  });

  it('indica código no encontrado en seguimiento', () => {
    const message = toUserMessage(new HttpErrorResponse({ status: 404 }), 'tracking');
    expect(message).toContain('No encontramos');
  });

  it('muestra el mensaje de validación del backend', () => {
    const message = toUserMessage(
      new HttpErrorResponse({ status: 400, error: { message: 'description: La descripción es obligatoria' } }),
      'create',
    );
    expect(message).toContain('La descripción es obligatoria');
  });
});

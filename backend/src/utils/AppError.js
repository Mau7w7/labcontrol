// Error de negocio con código HTTP. Los servicios lanzan AppError y el
// middleware errorHandler lo convierte en una respuesta JSON uniforme.
export class AppError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }

  static badRequest(msg, details) { return new AppError(400, msg, details); }
  static unauthorized(msg = 'No autenticado') { return new AppError(401, msg); }
  static forbidden(msg = 'No tienes permiso para realizar esta acción') { return new AppError(403, msg); }
  static notFound(msg = 'Recurso no encontrado') { return new AppError(404, msg); }
  static conflict(msg, details) { return new AppError(409, msg, details); }
}

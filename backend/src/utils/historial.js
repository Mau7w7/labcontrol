/**
 * Registra un movimiento en el historial (RN14: solo inserciones).
 * Recibe el cliente de Prisma o la transacción en curso (tx) para que el
 * movimiento se guarde junto con la operación que lo origina.
 */
export function registrarMovimiento(db, { tipo, descripcion, usuarioId, equipoId = null, solicitudId = null }) {
  return db.movimiento.create({ data: { tipo, descripcion, usuarioId, equipoId, solicitudId } });
}

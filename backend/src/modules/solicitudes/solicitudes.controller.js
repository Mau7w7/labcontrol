import * as service from './solicitudes.service.js';

export const crear = async (req, res) => res.status(201).json(await service.crear(req.valid.body, req.usuario));
export const listar = async (req, res) => res.json(await service.listar(req.valid.query, req.usuario));
export const obtener = async (req, res) => res.json(await service.obtener(req.valid.params.id, req.usuario));
export const cancelar = async (req, res) => res.json(await service.cancelar(req.valid.params.id, req.usuario));
export const autorizar = async (req, res) => res.json(await service.autorizar(req.valid.params.id, req.usuario));
export const rechazar = async (req, res) =>
  res.json(await service.rechazar(req.valid.params.id, req.valid.body, req.usuario));

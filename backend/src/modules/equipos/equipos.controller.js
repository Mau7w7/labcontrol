import * as service from './equipos.service.js';

export const listar = async (req, res) => res.json(await service.listar(req.valid.query));
export const obtener = async (req, res) => res.json(await service.obtener(req.valid.params.id));
export const disponibilidad = async (req, res) =>
  res.json(await service.disponibilidad(req.valid.params.id, req.valid.query));
export const crear = async (req, res) => res.status(201).json(await service.crear(req.valid.body, req.usuario));
export const actualizar = async (req, res) =>
  res.json(await service.actualizar(req.valid.params.id, req.valid.body, req.usuario));
export const darDeBaja = async (req, res) =>
  res.json(await service.darDeBaja(req.valid.params.id, req.valid.body, req.usuario));

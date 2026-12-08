import * as service from './usuarios.service.js';

export const listar = async (req, res) => res.json(await service.listar(req.valid.query));
export const listarDocentes = async (req, res) => res.json(await service.listarDocentes());
export const obtener = async (req, res) => res.json(await service.obtener(req.valid.params.id));
export const crear = async (req, res) => res.status(201).json(await service.crear(req.valid.body));
export const actualizar = async (req, res) =>
  res.json(await service.actualizar(req.valid.params.id, req.valid.body, req.usuario));

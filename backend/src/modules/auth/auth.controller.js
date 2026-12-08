import * as service from './auth.service.js';

export async function registrar(req, res) {
  res.status(201).json(await service.registrar(req.valid.body));
}

export async function login(req, res) {
  res.json(await service.login(req.valid.body));
}

export function me(req, res) {
  res.json(req.usuario);
}

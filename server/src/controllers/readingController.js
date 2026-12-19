import * as readingService from '../services/readingService.js';

export async function list(req, res, next) {
  try {
    const result = await readingService.listReadings(req.user.id, {
      date: req.query.date,
      page: req.query.page,
      limit: req.query.limit,
    });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function create(req, res, next) {
  try {
    const reading = await readingService.createReading(req.user.id, req.body || {});
    res.status(201).json(reading);
  } catch (err) {
    next(err);
  }
}

export async function update(req, res, next) {
  try {
    const reading = await readingService.updateReading(req.user.id, req.params.id, req.body || {});
    res.status(200).json(reading);
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    await readingService.deleteReading(req.user.id, req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

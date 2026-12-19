import * as reportService from '../services/reportService.js';

export async function daily(req, res, next) {
  try {
    const report = await reportService.getDailyReport(req.user.id, req.query.date);
    res.status(200).json(report);
  } catch (err) {
    next(err);
  }
}

export async function monthToDate(req, res, next) {
  try {
    const report = await reportService.getMonthToDateReport(req.user.id, req.query.date);
    res.status(200).json(report);
  } catch (err) {
    next(err);
  }
}

export async function monthly(req, res, next) {
  try {
    const report = await reportService.getMonthlyReport(req.user.id, req.query.date);
    res.status(200).json(report);
  } catch (err) {
    next(err);
  }
}

export async function chart(req, res, next) {
  try {
    const report = await reportService.getChartReport(
      req.user.id,
      req.query.range,
      req.query.date
    );
    res.status(200).json(report);
  } catch (err) {
    next(err);
  }
}

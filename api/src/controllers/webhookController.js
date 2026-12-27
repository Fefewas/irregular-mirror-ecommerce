const wompiService = require("../services/wompiService");

exports.wompi = async (req, res, next) => {
  try {
    await wompiService.processWebhook(req.body);
    res.sendStatus(200);
  } catch (err) {
    next(err);
  }
};

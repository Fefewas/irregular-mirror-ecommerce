const orderService = require("../services/orderService");

exports.getAll = async (req, res, next) => {
  try {
    const orders = await orderService.getAll();

    return res.status(200).json({
      success: true,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const order = await orderService.getById(req.params.id);

    return res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    const order = await orderService.create(req.body);

    return res.status(201).json({
      success: true,
      message: "Pedido creado correctamente.",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

exports.updateStatus = async (req, res, next) => {
  try {
    const order = await orderService.updateStatus(
      req.params.id,
      req.body.status,
    );

    return res.status(200).json({
      success: true,
      message: "Estado actualizado correctamente.",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

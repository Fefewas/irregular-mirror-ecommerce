const categoryService = require("../services/categoryService");

exports.getAll = async (req, res, next) => {
  try {
    const categories = await categoryService.getAll();
    return res.status(200).json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const category = await categoryService.create(req.body);
    return res.status(201).json({
      success: true,
      message: "Categoria creada correctamente.",
      data: category,
    });
  } catch (err) {
    next(next);
  }
};

exports.update = async (req, res, next) => {
  try {
    const category = await categoryService.update(req.params.id, req.body);
    return res.status(200).json({
      success: true,
      message: "Categoria actualizada correctamente.",
      data: category,
    });
  } catch (err) {
    next(err);
  }
};

exports.delete = async (req, res, next) => {
  try {
    await categoryService.delete(req.params.id);
    return res
      .status(204)
      .json({ success: true, message: "Categoria eliminada correctamente." });
  } catch (err) {
    next(err);
  }
};

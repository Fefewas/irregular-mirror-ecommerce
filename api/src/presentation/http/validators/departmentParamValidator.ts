import Joi, { type ObjectSchema } from "joi";

/** Letras con tildes, espacios y puntos, como en «Bogotá D.C.». */
const departmentParamSchema: ObjectSchema<{ department: string }> =
  Joi.object<{ department: string }>({
    department: Joi.string()
      .max(100)
      .pattern(/^[\p{L}\p{M}. ]*[\p{L}\p{M}.]$/u)
      .required(),
  });

export = departmentParamSchema;

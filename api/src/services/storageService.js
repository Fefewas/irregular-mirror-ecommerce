const supabase = require("../config/supabase");
const crypto = require("crypto");

class StorageService {
  async uploadProductImage(file) {
    const fileExt = file.originalname.split(".").pop();

    const fileName = `${crypto.randomUUID()}.${fileExt}`;

    const filePath = `products/${fileName}`;

    const { error } = await supabase.storage
      .from("products")
      .upload(filePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });

    if (error) {
      throw new Error("Error subiendo imagen a Supabase");
    }

    const { data } = supabase.storage.from("products").getPublicUrl(filePath);

    return data.publicUrl;
  }
}

module.exports = new StorageService();

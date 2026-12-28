import type { SupabaseClient } from "@supabase/supabase-js";
import type { ImageStorage } from "../../application/ports/services";
import { DomainError } from "../../domain/errors";
import type { Database } from "../persistence/database.types";

export class SupabaseImageStorage implements ImageStorage {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  async upload(
    path: string,
    content: Buffer,
    contentType: string,
  ): Promise<string> {
    const bucket = this.supabase.storage.from("products");
    const { error } = await bucket.upload(path, content, {
      contentType,
      upsert: false,
    });
    if (error) {
      throw new DomainError(
        502,
        "IMAGE_UPLOAD_FAILED",
        "Error subiendo imagen a Supabase",
        error,
      );
    }

    return bucket.getPublicUrl(path).data.publicUrl;
  }
}

// Handles DonationImage uploads (FR3) and pickup/delivery proof-of-completion uploads
// (FR7/FR12). Two providers supported: 'local' (disk, dev only) and 's3' (prod).
// TODO: implement the 's3' branch with @aws-sdk/client-s3 once a bucket exists.
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class UploadsService {
  constructor(private config: ConfigService) {}

  async saveFile(file: Express.Multer.File): Promise<{ url: string }> {
    const provider = this.config.get<string>('uploads.provider');

    if (provider === 's3') {
      // TODO: upload to S3 (this.config.get('uploads.bucket')) and return the public URL
      throw new Error('S3 upload not implemented yet');
    }

    // local dev fallback — writes to ./uploads and serves it statically (wire up
    // app.useStaticAssets or a dedicated GET /uploads/:filename route in main.ts)
    const uploadsDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

    // Sanitise the client-supplied filename: `file.originalname` can contain
    // path separators / traversal sequences ("../../evil.sh") and path.join would
    // happily write outside uploadsDir.
    const safeName = path
      .basename(file.originalname || 'file')
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(-100);
    const filename = `${Date.now()}-${safeName || 'file'}`;
    const target = path.join(uploadsDir, filename);

    // Defence in depth: never write outside the uploads directory.
    if (path.dirname(path.resolve(target)) !== path.resolve(uploadsDir)) {
      throw new Error('Invalid upload path');
    }

    fs.writeFileSync(target, file.buffer);

    return { url: `/uploads/${filename}` };
  }
}

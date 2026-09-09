import { Controller, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { UploadsService } from './uploads.service';

@Controller('uploads')
@UseGuards(JwtAuthGuard)
export class UploadsController {
  constructor(private uploadsService: UploadsService) {}

  // Generic single-file upload endpoint. Frontend attaches the returned `url` to
  // whichever record needs it (DonationImage.url, Pickup.proofUrl, Delivery.proofUrl).
  @Post()
  @UseInterceptors(FileInterceptor('file'))
  upload(@UploadedFile() file: Express.Multer.File) {
    // TODO: validate file type/size (images only, e.g. <= 5MB) before saving
    return this.uploadsService.saveFile(file);
  }
}

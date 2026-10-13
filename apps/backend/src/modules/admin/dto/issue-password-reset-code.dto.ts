import { Equals, IsBoolean } from 'class-validator';

export class IssuePasswordResetCodeDto {
  @IsBoolean()
  @Equals(true, { message: 'Verify the public user identity before issuing a reset code.' })
  identityVerified: boolean;
}

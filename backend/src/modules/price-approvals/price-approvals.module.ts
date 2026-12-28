import { Module } from '@nestjs/common';
import { PriceApprovalsController } from './price-approvals.controller';
import { PriceApprovalsService } from './price-approvals.service';

@Module({
  controllers: [PriceApprovalsController],
  providers: [PriceApprovalsService],
  exports: [PriceApprovalsService],
})
export class PriceApprovalsModule {}

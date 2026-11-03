import { Controller, Get, NotFoundException, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Response } from 'express';
import { WidgetService } from './widget.service';

@ApiExcludeController()
@Controller('widget')
export class WidgetController {
  constructor(private readonly widget: WidgetService) {}

  /** The <ac-consent-gather> web component bundle, matching this backend. */
  @Get('widget.js')
  script(@Res() res: Response) {
    const path = this.widget.scriptPath;
    if (!path) throw new NotFoundException('Consent widget is not installed');
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    // Not content-hashed: allow caching but revalidate so upgrades propagate.
    res.setHeader('Cache-Control', 'public, max-age=300, must-revalidate');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.sendFile(path);
  }

  @Get('manifest.json')
  manifest() {
    const manifest = this.widget.getManifest();
    if (!manifest)
      throw new NotFoundException('Consent widget is not installed');
    return manifest;
  }
}

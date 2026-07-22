import http from 'http';
import https from 'https';

export interface HealingReportSummary {
  runId: string;
  totalAttempts: number;
  successfulHeals: Array<{
    originalSelector: string;
    healedSelector: string;
    method?: string;
  }>;
  failedSelectors: Array<{
    originalSelector: string;
    error: string;
  }>;
}

export class NotificationService {
  private slackWebhookUrl: string | undefined;

  constructor() {
    this.slackWebhookUrl = process.env.SLACK_WEBHOOK_URL;
  }

  public async notifyHealingResults(summary: HealingReportSummary): Promise<void> {
    console.log(`\n============== 🛠️ SELF-HEALING SUMMARY REPORT [Run: ${summary.runId}] ==============`);
    console.log(`Total Healing Attempts: ${summary.totalAttempts}`);
    console.log(`Successfully Healed Locators: ${summary.successfulHeals.length}`);
    summary.successfulHeals.forEach((h, i) => {
      console.log(`  ${i + 1}. [HEALED] "${h.originalSelector}" ➔ "${h.healedSelector}" (${h.method || 'AI'})`);
    });

    if (summary.failedSelectors.length > 0) {
      console.log(`Failed / Unrecoverable Locators: ${summary.failedSelectors.length}`);
      summary.failedSelectors.forEach((f, i) => {
        console.log(`  ${i + 1}. [FAILED] "${f.originalSelector}" - ${f.error}`);
      });
    }
    console.log(`=========================================================================\n`);

    if (this.slackWebhookUrl) {
      await this.sendSlackNotification(summary);
    }
  }

  private async sendSlackNotification(summary: HealingReportSummary): Promise<void> {
    const healedList = summary.successfulHeals
      .map(h => `• \`${h.originalSelector}\` ➔ \`${h.healedSelector}\``)
      .join('\n');

    const slackPayload = {
      text: `🛠️ *Self-Healing Test Run Summary* (Run: \`${summary.runId}\`)`,
      attachments: [
        {
          color: summary.failedSelectors.length === 0 ? '#36a64f' : '#ffcc00',
          fields: [
            { title: 'Total Attempts', value: String(summary.totalAttempts), short: true },
            { title: 'Healed Locators', value: String(summary.successfulHeals.length), short: true },
            { title: 'Details', value: healedList || 'No locators required healing.', short: false }
          ]
        }
      ]
    };

    try {
      const url = new URL(this.slackWebhookUrl!);
      const body = JSON.stringify(slackPayload);
      const req = (url.protocol === 'https:' ? https : http).request(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body)
        }
      });
      req.on('error', (e) => console.warn('[Notifier] Slack notification error:', e.message));
      req.write(body);
      req.end();
    } catch (err: any) {
      console.warn('[Notifier] Failed to send Slack payload:', err.message);
    }
  }
}

export const notificationService = new NotificationService();

import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';

export function createSesMailer({
  region,
  accessKeyId,
  secretAccessKey,
  sessionToken,
  fromEmail,
  requestHandler = undefined,
}) {
  if (
    !region ||
    !accessKeyId ||
    !secretAccessKey ||
    typeof fromEmail !== 'string' ||
    !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(fromEmail)
  ) {
    throw new Error('Missing or invalid SES configuration.');
  }
  const client = new SESv2Client({
    region,
    credentials: { accessKeyId, secretAccessKey, ...(sessionToken ? { sessionToken } : {}) },
    maxAttempts: 1,
    ...(requestHandler ? { requestHandler } : {}),
  });
  return {
    async send({ email, link }) {
      const result = await client.send(
        new SendEmailCommand({
          FromEmailAddress: fromEmail,
          Destination: { ToAddresses: [email] },
          Content: {
            Simple: {
              Subject: { Data: 'Confirm your DenseLayers waitlist signup', Charset: 'UTF-8' },
              Body: {
                Text: {
                  Charset: 'UTF-8',
                  Data: [
                    'Confirm your email to join the DenseLayers reviewer waitlist:',
                    '',
                    link,
                    '',
                    'This link expires in 24 hours and can only be used once.',
                    'If you did not request this, you can ignore this email.',
                  ].join('\n'),
                },
              },
            },
          },
        }),
        { abortSignal: AbortSignal.timeout(8000) },
      );
      if (!result.MessageId) throw new Error('SES did not acknowledge the email.');
    },
  };
}

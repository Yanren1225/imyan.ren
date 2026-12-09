import { AwsClient } from 'aws4fetch'
import { env } from '$env/dynamic/private'

export interface R2Config {
  r2: AwsClient
  bucketName: string
  endpoint: string
}

export function getR2Config(): R2Config {
  const missing: string[] = []
  if (!env.R2_ACCOUNT_ID) missing.push('R2_ACCOUNT_ID')
  if (!env.R2_ACCESS_KEY_ID) missing.push('R2_ACCESS_KEY_ID')
  if (!env.R2_SECRET_ACCESS_KEY) missing.push('R2_SECRET_ACCESS_KEY')
  if (!env.R2_BUCKET_NAME) missing.push('R2_BUCKET_NAME')

  if (missing.length > 0) {
    throw new Error(`R2 credentials are not configured. Missing: ${missing.join(', ')}`)
  }

  const r2 = new AwsClient({
    accessKeyId: env.R2_ACCESS_KEY_ID!,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY!,
    service: 's3',
    region: 'auto',
  })

  return {
    r2,
    bucketName: env.R2_BUCKET_NAME!,
    endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  }
}

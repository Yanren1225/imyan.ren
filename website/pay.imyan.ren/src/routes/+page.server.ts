import QRCode from 'qrcode'
import type { PageServerLoad } from './$types'

export type PaymentId = 'alipay' | 'wechat' | 'qq'

export interface PaymentItem {
  id: PaymentId
  icon: string
  link: string
  qrDataUrl: string
}

const PAYMENT_DEFINITIONS: ReadonlyArray<Omit<PaymentItem, 'qrDataUrl'>> = [
  {
    id: 'alipay',
    icon: 'i-ri-alipay-fill',
    link: 'https://qr.alipay.com/fkx17810vgkiizqwtcqebfc',
  },
  {
    id: 'wechat',
    icon: 'i-ri-wechat-fill',
    link: 'wxp://f2f0tkJn97xBE_AALRqk5GQGYH5cu7L9keLG',
  },
  {
    id: 'qq',
    icon: 'i-ri-qq-fill',
    link: 'https://i.qianbao.qq.com/wallet/sqrcode.htm?m=tenpay&f=wallet&a=1&ac=F18F01A9E9104C71F8C43BE384C96F6213F4F51B993ACEA8806A94F08944E1C9&u=2323355219&n=%E6%B1%9D%E5%8D%97%E4%BA%AC',
  },
]

export const prerender = true

export const load: PageServerLoad = async () => {
  const payments: PaymentItem[] = await Promise.all(
    PAYMENT_DEFINITIONS.map(async (item) => ({
      ...item,
      qrDataUrl: await QRCode.toDataURL(item.link, {
        width: 480,
        margin: 0,
        color: { dark: '#080b0a', light: '#ffffff' },
      }),
    })),
  )

  return { payments }
}

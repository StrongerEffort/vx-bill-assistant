import type {
  AnalysisKind,
  BusinessMode,
  Confidence,
  Direction,
  NormalizedTransaction
} from './types'

export const LARGE_EXPENSE_CENTS = 10000 // 100 元
export const NOTABLE_EXPENSE_CENTS = 5000 // 50 元

const ACCOUNT_TRANSFER_KEYWORDS = [
  '充值', '提现', '零钱通', '理财通', '信用卡还款', '转入', '转出', '微粒贷', '还款', '分付', '零钱'
]

const PERSON_TRANSFER_TYPES = [
  '转账', '微信红包', '红包', '群收款', '扫二维码付款', '二维码收款', '收款',
  '个人收款', '面对面收款', 'AA收款', '赞赏', '亲属卡', '转账-退款'
]

const INCOME_KEYWORDS = [
  '补助', '补贴', '工资', '薪', '报酬', '劳务', '稿费', '稿酬', '项目款', '项目',
  '服务费', '服务器', '房租', '分成', '佣金', '报销', '结算', '尾款', '设计', '开发',
  '咨询', '兼职', '奖金', '课时费', '劳务费', '代购', '货款'
]

interface CategoryRule {
  category: string
  keywords: string[]
  mode: BusinessMode
}

// Ordered from most specific to most generic.
const EXPENSE_CATEGORIES: CategoryRule[] = [
  { category: '工作/经营', mode: 'business', keywords: ['服务器', 'AutoDL', 'autodl', '阿里云', '腾讯云', '云主机', '云服务', '域名', '软件', '办公', '打印', '算力', 'gpu', 'vps', '企业', '税', '记账', '设计', '代码', '开发'] },
  { category: '交通', mode: 'life', keywords: ['轨道交通', '地铁', '公交', '乘车', '滴滴', '打车', '出租车', '高铁', '火车', '机票', '航空', '12306', '单车', '骑行', '加油', '停车', '高速'] },
  { category: '餐饮', mode: 'life', keywords: ['面', '饭', '餐', '汉堡', '蜜雪', '奶茶', '咖啡', '美团外卖', '饿了么', '刀削', '铁锅', '烤', '煲', '和合谷', '醉面', '火锅', '小吃', '夜宵', '自助', '餐厅', '食堂', '外卖', '麦当劳', '肯德基', '华莱士', '炖', '料理', '烧烤', '餐饮'] },
  { category: '通讯/订阅', mode: 'life', keywords: ['话费', '流量', '宽带', '会员', '订阅', '月卡', '视频', '音乐', '网盘', '移动', '联通', '电信'] },
  { category: '居住', mode: 'life', keywords: ['房租', '水电', '物业', '燃气', '暖气', '家居', '家政'] },
  { category: '娱乐', mode: 'life', keywords: ['门票', '电影', '演出', '游戏', '景区', '展览', '游乐园', 'ktv', '健身', '景点'] },
  { category: '医疗', mode: 'life', keywords: ['医院', '药店', '挂号', '体检', '诊所', '药房'] },
  { category: '生活服务', mode: 'life', keywords: ['美发', '理发', '沙龙', '美容', '智能柜', '洗衣', '快递', '维修', '服务', '洗车', '保洁'] },
  { category: '购物', mode: 'life', keywords: ['京东', '拼多多', '淘宝', '天猫', '唯品会', '亚马逊', '超市', '便利店', '商城', '售货机', '订单', '旗舰店', '专卖店', '购买', '商店'] }
]

function includesAny(text: string, keywords: string[]): string | null {
  const lower = text.toLowerCase()
  for (const k of keywords) {
    if (lower.includes(k.toLowerCase())) return k
  }
  return null
}

export interface ClassificationInput {
  type: string
  counterparty: string
  product: string
  direction: Direction
  status: string
  note: string
  amountCents: number
}

export interface ClassificationOutput {
  analysisKind: AnalysisKind
  category: string
  businessMode: BusinessMode
  confidence: Confidence
  reasons: string[]
  needsReview: boolean
}

function result(
  analysisKind: AnalysisKind,
  category: string,
  businessMode: BusinessMode,
  confidence: Confidence,
  reasons: string[],
  needsReview: boolean
): ClassificationOutput {
  return { analysisKind, category, businessMode, confidence, reasons, needsReview }
}

/**
 * Apply ordered, explainable rules to a raw transaction.
 * Priority: refund -> account transfer -> person transfer -> merchant/income fallback.
 */
export function classifyTransaction(input: ClassificationInput): ClassificationOutput {
  const { type, counterparty, product, direction, status, note, amountCents } = input
  const reasons: string[] = []
  const isRefundType = type.includes('退款')
  const isRefundStatus = status.includes('退款')

  // 1. Refund (both the returned money and the original payment that was reversed).
  if (isRefundType || isRefundStatus) {
    const source = isRefundType ? `交易类型「${type}」` : `当前状态「${status}」`
    reasons.push(`退款流水（${source}），不计入真实收支`)
    return result('neutral', '退款', 'transfer', 'high', reasons, true)
  }

  // 2. Account transfers between the user's own buckets (零钱 <-> 零钱通 etc.).
  const accountHit = includesAny(type, ACCOUNT_TRANSFER_KEYWORDS)
  if (accountHit || direction === 'neutral') {
    reasons.push(`账户内部调拨（命中「${accountHit ?? '收/支为空'}」），非真实收支`)
    return result('neutral', '中性/账户调拨', 'transfer', 'high', reasons, false)
  }

  // 3. Person-to-person transfers / red packets / group collections.
  const isPersonTransfer = PERSON_TRANSFER_TYPES.some((t) => type.includes(t) || t.includes(type))
  if (isPersonTransfer) {
    const searchable = `${product} ${note}`
    const incomeHit = direction === 'income' ? includesAny(searchable, INCOME_KEYWORDS) : null
    if (direction === 'income' && incomeHit) {
      reasons.push(`个人转账收入，命中收入关键词「${incomeHit}」，计入真实收入`)
      return result('income', '工作/经营', 'business', 'medium', reasons, true)
    }
    if (direction === 'income') {
      reasons.push(`个人收款「${counterparty || '未知对方'}」，疑似垫付还款/代收，不计入收入`)
      return result('neutral', '转账代收代付', 'transfer', 'medium', reasons, true)
    }
    reasons.push(`个人转账「${counterparty || '未知对方'}」，可能为垫付/借款/代付，不计入消费`)
    return result('neutral', '转账代收代付', 'transfer', 'medium', reasons, true)
  }

  // 4. Expenses: categorize by product first, then counterparty.
  if (direction === 'expense') {
    const cat = categorizeExpense(product, counterparty, note)
    if (cat) {
      reasons.push(`命中分类关键词「${cat.keyword}」`)
      let needsReview = false
      if (amountCents >= LARGE_EXPENSE_CENTS) {
        reasons.push('大额支出（≥100元），建议回忆是否必要或被坑')
        needsReview = true
      } else if (amountCents >= NOTABLE_EXPENSE_CENTS) {
        reasons.push('较大额支出（≥50元），可回忆一下')
        needsReview = true
      }
      return result('expense', cat.category, cat.mode, 'high', reasons, needsReview)
    }
    reasons.push('未能自动归类，请人工确认')
    const needsReview = amountCents >= NOTABLE_EXPENSE_CENTS
    if (needsReview) reasons.push('无法归类且金额较大')
    return result('expense', '其他', 'life', 'low', reasons, needsReview || true)
  }

  // 5. Other income (merchant settlement etc.).
  if (direction === 'income') {
    reasons.push('收入流水（非退款/转账），计入真实收入')
    return result('income', '其他收入', 'business', 'medium', reasons, true)
  }

  // 6. Unknown.
  reasons.push('无法判断收支方向，请人工确认')
  return result('neutral', '其他', 'unknown', 'low', reasons, true)
}

function categorizeExpense(
  product: string,
  counterparty: string,
  note: string
): { category: string; mode: BusinessMode; keyword: string } | null {
  // Product first (most specific), then counterparty/note.
  for (const pass of [product, `${counterparty} ${note}`]) {
    for (const rule of EXPENSE_CATEGORIES) {
      const hit = includesAny(pass, rule.keywords)
      if (hit) return { category: rule.category, mode: rule.mode, keyword: hit }
    }
  }
  return null
}

/** Classify fields that the user has not overridden. */
export function applyClassification(transaction: NormalizedTransaction): NormalizedTransaction {
  const out = classifyTransaction({
    type: transaction.type,
    counterparty: transaction.counterparty,
    product: transaction.product,
    direction: transaction.direction,
    status: transaction.status,
    note: transaction.note,
    amountCents: transaction.amountCents
  })
  const overrides = transaction.overrides ?? {}
  return {
    ...transaction,
    analysisKind: overrides.analysisKind ?? out.analysisKind,
    category: overrides.category ?? out.category,
    businessMode: overrides.businessMode ?? out.businessMode,
    confidence: overrides.analysisKind || overrides.category ? 'high' : out.confidence,
    reasons: out.reasons,
    needsReview: overrides.isReviewed ? false : out.needsReview,
    isReviewed: overrides.isReviewed ?? transaction.isReviewed,
    overrides
  }
}

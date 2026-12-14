/**
 * dsh-commandcode-go — floating usage window (Client half).
 *
 * Registered through the `dsh.client` bundle format: the Host serves this file
 * from the package's `./client` export and the shell materialises the factory
 * lazily.  The window lives in the layout's `shell.overlay` slot, so it floats
 * above the three-column frame, drags anywhere, and survives page navigation.
 *
 * Data comes from the plugin's own read-only `/dsh-commandcode-go/usage` route;
 * the API key never reaches the browser.
 */

window.__ModuleLoader__.load({
  id: 'dsh-commandcode-go',
  factory: (require) => {
    const module = { exports: {} }
    const exports = module.exports
    const React = require('react')
    const h = React.createElement
    const useState = React.useState
    const useEffect = React.useEffect
    const useRef = React.useRef
    const useCallback = React.useCallback

    const API_URL = '/dsh-commandcode-go/usage'
    const WIDGET_SETTINGS_EVENT = 'dsh-commandcode-go:widget-settings'
    const STORAGE_KEY = 'dsh-commandcode-go:usage-window:v1'
    const CARD_WIDTH = 268
    const BUBBLE = 62
    const MARGIN = 12
    const TOP_INSET = { min: 40, max: 200, default: 56 }
    const validTopInset = (value) => Number.isInteger(value) && value >= TOP_INSET.min && value <= TOP_INSET.max

    const CSS = [
      '.ccu-root{-webkit-app-region:no-drag;app-region:no-drag;position:fixed;z-index:10010;pointer-events:auto;touch-action:none;font-family:inherit;color:var(--dsw-alias-label-primary);-webkit-user-select:none;user-select:none}',
      '.ccu-card{width:' + CARD_WIDTH + 'px;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l1);border-radius:14px;background:var(--dsw-alias-bg-layer-1);box-shadow:0 12px 32px rgba(0,0,0,.16),0 2px 6px rgba(0,0,0,.08);overflow:hidden}',
      '.ccu-head{display:flex;align-items:center;gap:7px;padding:8px 7px 8px 10px;cursor:grab;touch-action:none;background:var(--dsw-alias-bg-layer-2);border-bottom:1px solid var(--dsw-alias-border-l1)}',
      '.ccu-head:active{cursor:grabbing}',
      '.ccu-card{cursor:default}',
      '.ccu-card a{cursor:pointer}',
      '.ccu-mark{width:20px;height:20px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;letter-spacing:-.02em;color:#fff;background:linear-gradient(135deg,#7c5cff,#4f8cff);flex:none}',
      '.ccu-title{font-size:12px;font-weight:600;white-space:nowrap;letter-spacing:-.01em}',
      '.ccu-pill{font-size:10px;font-weight:600;line-height:1;padding:3px 6px;border-radius:999px;color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent);flex:none}',
      '.ccu-grow{flex:1}',
      '.ccu-btn{width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center;border:none;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;padding:0;flex:none;transition:background .12s ease,color .12s ease}',
      '.ccu-btn:hover{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary)}',
      '.ccu-btn svg{width:13px;height:13px;display:block}',
      '.ccu-btn.spin svg{animation:ccu-spin .9s linear infinite}',
      '@keyframes ccu-spin{to{transform:rotate(360deg)}}',
      '.ccu-body{padding:11px 12px 12px}',
      '.ccu-hero{display:flex;align-items:baseline;gap:6px}',
      '.ccu-amount{font-size:24px;font-weight:650;letter-spacing:-.025em;line-height:1;font-variant-numeric:tabular-nums}',
      '.ccu-of{font-size:11px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}',
      '.ccu-meta{display:flex;justify-content:space-between;gap:8px;font-size:10.5px;color:var(--dsw-alias-label-secondary);margin-top:6px;font-variant-numeric:tabular-nums}',
      '.ccu-track{height:6px;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 9%,transparent);overflow:hidden;margin-top:7px}',
      '.ccu-track.sm{height:4px;margin-top:0}',
      '.ccu-fill{height:100%;border-radius:999px;background:var(--dsw-alias-brand-primary);transition:width .45s cubic-bezier(.2,.8,.2,1)}',
      '.ccu-fill.warn{background:#e5484d}',
      '.ccu-wins{display:flex;flex-direction:column;gap:10px;margin-top:12px;padding-top:11px;border-top:1px solid var(--dsw-alias-border-l1)}',
      '.ccu-row{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:11px;margin-bottom:5px}',
      '.ccu-row .k{color:var(--dsw-alias-label-secondary)}',
      '.ccu-row .v{font-weight:600;font-variant-numeric:tabular-nums}',
      '.ccu-hint{font-size:10px;color:var(--dsw-alias-label-secondary);margin-top:4px;font-variant-numeric:tabular-nums}',
      '.ccu-foot{margin-top:11px;padding-top:10px;border-top:1px solid var(--dsw-alias-border-l1);display:flex;flex-direction:column;gap:4px;font-size:10.5px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}',
      '.ccu-foot .line{display:flex;justify-content:space-between;gap:8px}',
      '.ccu-link{display:inline-flex;align-items:center;gap:3px;margin-top:9px;font-size:11px;font-weight:500;color:var(--dsw-alias-brand-primary);text-decoration:none;cursor:pointer}',
      '.ccu-link:hover{text-decoration:underline}',
      '.ccu-state{font-size:11px;line-height:1.55;color:var(--dsw-alias-label-secondary);padding:2px 0 1px}',
      '.ccu-state.error{color:var(--dsw-alias-label-primary)}',
      '.ccu-retry{margin-top:8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);border-radius:7px;padding:4px 10px;font-size:11px;cursor:pointer}',
      '.ccu-retry:hover{border-color:var(--dsw-alias-brand-primary)}',
      '.ccu-skel{height:8px;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 8%,transparent);animation:ccu-pulse 1.2s ease-in-out infinite}',
      '@keyframes ccu-pulse{0%,100%{opacity:.45}50%{opacity:.9}}',
      '.ccu-bubble{width:' + BUBBLE + 'px;height:' + BUBBLE + 'px;border-radius:50%;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);box-shadow:0 8px 24px rgba(0,0,0,.2),0 1px 3px rgba(0,0,0,.1);position:relative;display:flex;align-items:center;justify-content:center;cursor:grab;touch-action:none}',
      '.ccu-bubble:active{cursor:grabbing}',
      '.ccu-mini-bars{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}',
      '.ccu-tabs{display:flex;gap:4px;padding:8px 12px 0}',
      '.ccu-tab{flex:1;border:0;border-radius:7px;padding:6px;background:transparent;color:inherit;font:inherit;font-size:11px;cursor:pointer}',
      '.ccu-tab[aria-selected=true]{background:var(--dsw-alias-bg-layer-2);font-weight:600}',
      '.ccu-bubble-core{position:relative;width:44px;height:30px;background:transparent;display:flex;align-items:center;justify-content:center;font-size:9.5px;font-weight:650;letter-spacing:-.02em;font-variant-numeric:tabular-nums}',
    ].join('\n')

    function clamp(value, min, max) {
      return Math.min(Math.max(value, min), max)
    }

    function clampPosition(x, y, width, height, topInset = TOP_INSET.default) {
      const vw = window.innerWidth || 0
      const vh = window.innerHeight || 0
      // Keep saved positions and drag targets below the desktop title bar.
      const maxY = Math.max(MARGIN, vh - height - MARGIN)
      const minY = Math.min(topInset, maxY)
      return {
        x: clamp(Number.isFinite(x) ? x : vw - width - 28, MARGIN, Math.max(MARGIN, vw - width - MARGIN)),
        y: clamp(Number.isFinite(y) ? y : 96, minY, maxY),
      }
    }

    function loadPrefs() {
      try {
        const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null')
        if (!raw || typeof raw !== 'object') return {}
        return {
          x: typeof raw.x === 'number' && Number.isFinite(raw.x) ? raw.x : null,
          y: typeof raw.y === 'number' && Number.isFinite(raw.y) ? raw.y : null,
          collapsed: raw.collapsed === true,
          page: raw.page === 'api' ? 'api' : 'subscription',
        }
      } catch (error) {
        return {}
      }
    }

    function savePrefs(prefs) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
      } catch (error) {
        // Private mode or a quota error: the window still drags, it just forgets.
      }
    }

    function money(value) {
      const n = Number(value) || 0
      if (n > 0 && n < 0.005) return '<$0.01'
      return '$' + n.toFixed(2)
    }

    function tokens(value) {
      const n = Number(value) || 0
      if (n >= 1e9) return (n / 1e9).toFixed(1).replace(/\.0$/, '') + 'B'
      if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M'
      if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K'
      return String(Math.round(n))
    }

    function percent(value) {
      const n = Number(value) || 0
      if (n > 0 && n < 0.1) return '<0.1%'
      return (n >= 10 ? n.toFixed(0) : n.toFixed(1)) + '%'
    }

    function shortDate(iso) {
      if (typeof iso !== 'string' || !iso) return null
      const at = new Date(iso)
      if (Number.isNaN(at.getTime())) return null
      return at.getMonth() + 1 + '月' + at.getDate() + '日'
    }

    function countdown(resetAt, now, exceeded) {
      if (!Number.isFinite(resetAt)) return null
      const ms = resetAt - now
      const prefix = exceeded ? '已用尽，' : ''
      if (ms <= 0) return prefix + '即将重置'
      const totalMinutes = Math.floor(ms / 60000)
      const days = Math.floor(totalMinutes / 1440)
      const hours = Math.floor((totalMinutes % 1440) / 60)
      const minutes = totalMinutes % 60
      let left
      if (days > 0) left = days + ' 天 ' + hours + ' 小时'
      else if (hours > 0) left = hours + ' 小时 ' + minutes + ' 分'
      else if (minutes > 0) left = minutes + ' 分钟'
      else left = Math.max(1, Math.ceil(ms / 1000)) + ' 秒'
      return prefix + left + '后重置'
    }

    const RefreshIcon = () =>
      h('svg', { viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true },
        h('path', {
          d: 'M20 12a8 8 0 1 1-2.34-5.66M20 4v4h-4',
          stroke: 'currentColor',
          strokeWidth: 2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      )

    const CollapseIcon = () =>
      h('svg', { viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true },
        h('path', {
          d: 'M5 12h14',
          stroke: 'currentColor',
          strokeWidth: 2,
          strokeLinecap: 'round',
        }),
      )

    function WindowRow({ label, info, now }) {
      if (!info) return null
      const hint = countdown(info.resetAt, now, info.exceeded)
      const warn = info.exceeded || info.percent >= 90
      return h('div', null,
        h('div', { className: 'ccu-row' },
          h('span', { className: 'k' }, label),
          h('span', { className: 'v' }, money(info.used) + ' / ' + money(info.cap)),
        ),
        h('div', { className: 'ccu-track sm', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(info.percent) },
          h('div', { className: 'ccu-fill' + (warn ? ' warn' : ''), style: { width: Math.max(info.percent > 0 ? 2 : 0, info.percent) + '%' } }),
        ),
        hint ? h('div', { className: 'ccu-hint' }, hint) : null,
      )
    }

    function UsageCard({ data, now, loading, error, refreshing, onRefresh, onCollapse, onStartDrag, page, onPage }) {
      const plan = data && data.plan
      const credits = data && data.credits
      const windows = (data && data.windows) || {}
      const usage = (data && data.usage) || {}
      const links = (data && data.links) || {}
      const periodEnd = plan && shortDate(plan.currentPeriodEnd)
      const renewal = plan
        ? plan.cancelAtPeriodEnd
          ? '到期后不再续费'
          : periodEnd
            ? periodEnd + '续费'
            : null
        : null
      const subscription = subscriptionBalance(data)
      const isApi = page === 'api'
      const usagePercent = subscription.usagePercent
      const apiRemaining = credits ? credits.purchasedRemaining : 0
      const warn = usagePercent >= 90

      let body
      if (loading) {
        body = h('div', { className: 'ccu-body' },
          h('div', { className: 'ccu-skel', style: { width: '56%', height: 22, marginBottom: 12 } }),
          h('div', { className: 'ccu-skel', style: { width: '100%' } }),
          h('div', { className: 'ccu-skel', style: { width: '82%', marginTop: 14 } }),
          h('div', { className: 'ccu-skel', style: { width: '64%', marginTop: 8 } }),
        )
      } else if (error) {
        body = h('div', { className: 'ccu-body' },
          h('div', { className: 'ccu-state error' }, error),
          h('button', { className: 'ccu-retry', type: 'button', onClick: onRefresh }, '重新获取'),
        )
      } else {
        body = h('div', { className: 'ccu-body' },
          h('div', { className: 'ccu-hero' },
            h('span', { className: 'ccu-amount' }, money(isApi ? apiRemaining : subscription.remaining)),
            h('span', { className: 'ccu-of' }, isApi ? 'API 购买额度剩余' : subscription.total === null ? '订阅余额 / 总额未知' : '剩余 / ' + money(subscription.total)),
          ),
          !isApi && usagePercent !== null ? h('div', { className: 'ccu-track', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(usagePercent) },
            h('div', { className: 'ccu-fill' + (warn ? ' warn' : ''), style: { width: Math.max(usagePercent > 0 ? 2 : 0, usagePercent) + '%' } }),
          ) : null,
          h('div', { className: 'ccu-meta' },
            h('span', null, isApi ? '赠送额度（另计）' : subscription.used === null ? '本期消耗未知' : '本期已用 ' + money(subscription.used)),
            h('span', null, isApi ? money(credits ? credits.freeRemaining : 0) : usagePercent === null ? '—' : percent(usagePercent)),
          ),
          !isApi && windows.limited ? h('div', { className: 'ccu-wins' },
            h(WindowRow, { label: '5 小时窗口', info: windows.fiveHour, now }),
            h(WindowRow, { label: '每周窗口', info: windows.weekly, now }),
          ) : null,
          isApi ? h('div', { className: 'ccu-hint' }, '充值余额与订阅分开计量；API 独立累计消耗暂无数据。') : null,
          h('div', { className: 'ccu-foot' },
            h('div', { className: 'line' },
              h('span', null, '账户合计 ' + (usage.requests || 0) + ' 次请求'),
              h('span', null, tokens(usage.totalTokens) + ' tokens'),
            ),
            !isApi && renewal ? h('div', { className: 'line' },
              h('span', null, periodEnd ? periodEnd + '周期结束' : '订阅'),
              h('span', null, renewal),
            ) : null,
            data && data.generatedAt
              ? h('div', { className: 'line' },
                  h('span', null, '更新于 ' + new Date(data.generatedAt).toLocaleTimeString()),
                  data.account && data.account.userName ? h('span', null, '@' + data.account.userName) : null,
                )
              : null,
          ),
          links.billing
            ? h('a', { className: 'ccu-link', href: links.billing, target: '_blank', rel: 'noreferrer noopener' },
                '查看账单与用量',
                h('span', { 'aria-hidden': true }, '↗'),
              )
            : null,
        )
      }

      return h('div', { className: 'ccu-card', 'data-ccu-drag': 'true', onPointerDown: onStartDrag },
        h('div', { className: 'ccu-head' },
          h('span', { className: 'ccu-mark' }, 'CC'),
          h('span', { className: 'ccu-title' }, 'Command Code'),
          plan ? h('span', { className: 'ccu-pill' }, plan.name) : null,
          h('span', { className: 'ccu-grow' }),
          h('button', {
            className: 'ccu-btn' + (refreshing ? ' spin' : ''),
            type: 'button',
            title: '刷新用量',
            'aria-label': '刷新用量',
            'data-ccu-no-drag': 'true',
            onPointerDown: (event) => event.stopPropagation(),
            onClick: onRefresh,
          }, h(RefreshIcon)),
          h('button', {
            className: 'ccu-btn',
            type: 'button',
            title: '收起为悬浮球',
            'aria-label': '收起为悬浮球',
            'data-ccu-no-drag': 'true',
            onPointerDown: (event) => event.stopPropagation(),
            onClick: onCollapse,
          }, h(CollapseIcon)),
        ),
        h('div', { className: 'ccu-tabs', role: 'tablist', 'aria-label': '用量类型' },
          ['subscription', 'api'].map(id => h('button', { key: id, type: 'button', role: 'tab', className: 'ccu-tab', 'aria-selected': page === id, onClick: () => onPage(id) }, id === 'api' ? 'API / 按量' : '订阅'))),
        body,
      )
    }

    function subscriptionBalance(data) {
      if (data && data.balances) return data.balances.subscription
      const remaining = data && data.credits ? data.credits.monthlyRemaining : 0
      const total = data && data.plan && data.plan.status === 'active' && Number.isFinite(data.plan.monthlyCredits) ? data.plan.monthlyCredits : null
      const used = total === null ? null : Math.max(0, total - remaining)
      return { remaining, total, used, usagePercent: total > 0 ? clamp(used / total * 100, 0, 100) : null }
    }

    function miniHint(data, now) {
      const balance = subscriptionBalance(data)
      const lines = ['订阅剩余 ' + money(balance.remaining)]
      const windows = data && data.windows
      if (windows && windows.limited) {
        for (const [label, info] of [['5 小时', windows.fiveHour], ['每周', windows.weekly]]) {
          if (info) lines.push(label + '已用 ' + percent(info.percent) + ' · ' + money(info.used) + ' / ' + money(info.cap) + ' · ' + (countdown(info.resetAt, now, info.exceeded) || '未开始计时'))
        }
      }
      return lines.join("\n")
    }

    function MiniBars({ windows }) {
      return h('svg', { className: 'ccu-mini-bars', viewBox: '0 0 64 64', 'aria-hidden': true },
        // Shared center (32, 32), radius 24. Leave 30-degree gaps so round caps
        // still have a clearly visible separation at the actual floating-button size.
        [['M 12.340 18.234 A 24 24 0 0 1 51.660 18.234', windows.fiveHour], ['M 55.909 29.908 A 24 24 0 1 1 8.091 29.908', windows.weekly]].map(([d, info], i) => {
          if (!info) return null
          const used = clamp(info.percent, 0, 100)
          return h('g', { key: i },
            h('path', { d, fill: 'none', stroke: '#d1d5db', strokeWidth: 5, strokeLinecap: 'round' }),
            h('path', { d, fill: 'none', stroke: 'var(--dsw-alias-brand-primary, #6366f1)', strokeWidth: 5, strokeLinecap: 'round', pathLength: 100, strokeDasharray: (100 - used) + ' 100', strokeDashoffset: -used, opacity: used >= 100 ? 0 : 1 }),
          )
        }),
      )
    }

    function UsageWindow() {
      const [prefs] = useState(loadPrefs)
      const [position, setPosition] = useState(() => {
        const width = prefs.collapsed ? BUBBLE : CARD_WIDTH
        const height = prefs.collapsed ? BUBBLE : 300
        const x = prefs.x === null ? (window.innerWidth || 1200) - width - 28 : prefs.x
        const y = prefs.y === null ? 96 : prefs.y
        return clampPosition(x, y, width, height)
      })
      const [collapsed, setCollapsed] = useState(prefs.collapsed === true)
      const [data, setData] = useState(null)
      const [error, setError] = useState(null)
      const [loading, setLoading] = useState(true)
      const [refreshing, setRefreshing] = useState(false)
      const [now, setNow] = useState(() => Date.now())
      const rootRef = useRef(null)
      const dragRef = useRef(null)
      const [page, setPage] = useState(prefs.page === 'api' ? 'api' : 'subscription')
      useEffect(() => () => { if (dragRef.current) dragRef.current.cancel() }, [])

      const currentSize = useCallback(() => {
        const el = rootRef.current
        return {
          width: el ? el.offsetWidth : collapsed ? BUBBLE : CARD_WIDTH,
          height: el ? el.offsetHeight : collapsed ? BUBBLE : 300,
        }
      }, [collapsed])

      const [widgetEnabled, setWidgetEnabled] = useState(null)
      const [topInset, setTopInset] = useState(TOP_INSET.default)
      const requestRef = useRef(null)
      const suppressClick = useRef(false)
      const refresh = useCallback(async (silent) => {
        requestRef.current?.abort()
        const request = new AbortController()
        requestRef.current = request
        if (!silent) setRefreshing(true)
        try {
          const response = await fetch(API_URL, {
            method: 'GET',
            headers: { accept: 'application/json' },
            cache: 'no-store',
            signal: request.signal,
          })
          if (!response.ok) throw new Error('用量接口返回 HTTP ' + response.status)
          const body = await response.json()
          if (request.signal.aborted) return
          if (validTopInset(body?.usageTopInset)) setTopInset(body.usageTopInset)
          if (typeof body?.widgetEnabled === 'boolean') setWidgetEnabled(body.widgetEnabled)
          if (!body || body.ok !== true) {
            setData(null)
            setError((body && body.error && body.error.message) || '暂时读不到用量。')
          } else {
            setData(body)
            setError(null)
          }
        } catch (failure) {
          if (!request.signal.aborted) setError(failure && failure.message ? failure.message : String(failure))
        } finally {
          if (requestRef.current === request) {
            requestRef.current = null
            setLoading(false)
            setRefreshing(false)
          }
        }
      }, [])

      useEffect(() => {
        const onSettings = ({ detail }) => {
          if (typeof detail?.enabled !== 'boolean') return
          dragRef.current?.cancel()
          if (validTopInset(detail.topInset)) setTopInset(detail.topInset)
          setWidgetEnabled(detail.enabled)
          if (detail.enabled) refresh(false)
          else {
            requestRef.current?.abort()
            requestRef.current = null
            setRefreshing(false)
          }
        }
        window.addEventListener(WIDGET_SETTINGS_EVENT, onSettings)
        refresh(false)
        return () => {
          window.removeEventListener(WIDGET_SETTINGS_EVENT, onSettings)
          requestRef.current?.abort()
          requestRef.current = null
        }
      }, [refresh])

      const intervalSeconds = (data && Number(data.refreshSeconds)) || 60
      useEffect(() => {
        if (widgetEnabled === false) return
        const timer = window.setInterval(() => refresh(true), Math.max(15, intervalSeconds) * 1000)
        return () => window.clearInterval(timer)
      }, [refresh, intervalSeconds, widgetEnabled])

      useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 30000)
        return () => window.clearInterval(timer)
      }, [])

      useEffect(() => {
        const onResize = () => {
          const size = currentSize()
          setPosition((current) => clampPosition(current.x, current.y, size.width, size.height, topInset))
        }
        window.addEventListener('resize', onResize)
        return () => window.removeEventListener('resize', onResize)
      }, [currentSize, topInset])

      useEffect(() => {
        savePrefs({ x: position.x, y: position.y, collapsed, page })
      }, [position.x, position.y, collapsed, page])

      useEffect(() => {
        const frame = window.requestAnimationFrame(() => {
          const size = currentSize()
          setPosition((current) => clampPosition(current.x, current.y, size.width, size.height, topInset))
        })
        return () => window.cancelAnimationFrame(frame)
      }, [collapsed, page, data, loading, error, currentSize, topInset, widgetEnabled])

      // Drag from anywhere on the card (controls opt out with
      // [data-ccu-no-drag]); window-level listeners survive pointer capture
      // loss and the overlay layer's own pointer-events rules.
      const startDrag = useCallback((event) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return
        const target = event.target
        if (target && typeof target.closest === 'function'
          && target.closest('button, a, input, select, textarea, [data-ccu-no-drag]')) return
        if (dragRef.current) dragRef.current.cancel()
        const drag = {
          id: event.pointerId,
          sx: event.clientX,
          sy: event.clientY,
          ox: position.x,
          oy: position.y,
          moved: false,
          bubble: collapsed,
        }
        dragRef.current = drag
        suppressClick.current = false
        const handle = event.currentTarget
        try { if (handle && handle.setPointerCapture) handle.setPointerCapture(event.pointerId) } catch (failure) { /* older engine */ }
        if (!drag.bubble) event.preventDefault()
        event.stopPropagation()

        const previousSelect = document.body ? document.body.style.userSelect : ''
        if (document.body) document.body.style.userSelect = 'none'

        const onMove = (moveEvent) => {
          if (moveEvent.pointerId !== drag.id) return
          const dx = moveEvent.clientX - drag.sx
          const dy = moveEvent.clientY - drag.sy
          if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true
          if (!drag.moved) return
          const size = currentSize()
          setPosition(clampPosition(drag.ox + dx, drag.oy + dy, size.width, size.height, topInset))
        }

        const finish = (upEvent) => {
          if (upEvent && upEvent.pointerId !== undefined && upEvent.pointerId !== drag.id) return
          window.removeEventListener('pointermove', onMove, true)
          window.removeEventListener('pointerup', finish, true)
          window.removeEventListener('pointercancel', cancel, true)
          window.removeEventListener('blur', cancel)
          handle.removeEventListener('lostpointercapture', cancel)
          if (document.body) document.body.style.userSelect = previousSelect
          if (dragRef.current !== drag) return
          dragRef.current = null
          try { if (handle && handle.releasePointerCapture) handle.releasePointerCapture(drag.id) } catch (failure) { /* already released */ }
          const size = currentSize()
          setPosition((current) => clampPosition(current.x, current.y, size.width, size.height, topInset))
          if (drag.bubble) suppressClick.current = drag.moved || upEvent?.type !== 'pointerup'
        }

        const cancel = () => finish()
        drag.cancel = cancel
        handle.addEventListener('lostpointercapture', cancel)
        window.addEventListener('blur', cancel)
        window.addEventListener('pointermove', onMove, true)
        window.addEventListener('pointerup', finish, true)
        window.addEventListener('pointercancel', cancel, true)
      }, [position.x, position.y, collapsed, currentSize, topInset])

      if ((widgetEnabled ?? data?.widgetEnabled) === false) return null

      const usagePercent = subscriptionBalance(data).usagePercent

      return h(React.Fragment, null,
        h('style', { 'data-ccu-style': 'true' }, CSS),
        h('div', {
          ref: rootRef,
          className: 'ccu-root',
          style: { left: position.x + 'px', top: position.y + 'px' },
        },
          collapsed
            ? h('div', {
                className: 'ccu-bubble',
                role: 'button',
                tabIndex: 0,
                title: page === 'api' ? 'API 剩余 ' + money(data && data.credits ? data.credits.purchasedRemaining : 0) : miniHint(data, now),
                'aria-label': '展开 Command Code 用量',
                onPointerDown: startDrag,
                onClick: (event) => {
                  if (event.detail !== 0 && (dragRef.current?.moved || suppressClick.current)) return
                  setCollapsed(false)
                },
                onKeyDown: (event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    setCollapsed(false)
                  }
                },
              },
                page === 'subscription' && data && data.windows && data.windows.limited ? h(MiniBars, { windows: data.windows }) : null,
                h('div', { className: 'ccu-bubble-core' }, loading || error ? '—' : page === 'api' ? money(data && data.credits ? data.credits.purchasedRemaining : 0) : usagePercent === null ? '—' : percent(usagePercent)),
              )
            : h(UsageCard, {
                data,
                now,
                loading,
                error,
                refreshing,
                onRefresh: () => refresh(false),
                onCollapse: () => setCollapsed(true),
                onStartDrag: startDrag,
                page,
                onPage: setPage,
              }),
        ),
      )
    }


    const SETTINGS_API = '/dsh-commandcode-go/settings'
    const MODELS_REFRESH_API = '/dsh-commandcode-go/models/refresh'

    const SETTINGS_CSS = [
      '.ccs-root{display:flex;flex-direction:column;gap:14px;max-width:760px;font-size:13px;color:var(--dsw-alias-label-primary)}',
      '.ccs-title{font-size:15px;font-weight:600;margin:0}',
      '.ccs-sub{font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary);margin:2px 0 0}',
      '.ccs-card{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1);padding:12px 14px;display:flex;flex-direction:column;gap:10px}',
      '.ccs-card-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}',
      '.ccs-card-title{font-size:13px;font-weight:600}',
      '.ccs-field{display:flex;gap:8px;align-items:center}',
      '.ccs-input{flex:1;min-width:0;box-sizing:border-box;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);border-radius:8px;padding:6px 10px;font-size:13px;color:var(--dsw-alias-label-primary);outline:none;font-family:inherit}',
      '.ccs-input:focus{border-color:var(--dsw-alias-brand-primary)}',
      '.ccs-btn{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);border-radius:8px;padding:5px 12px;font-size:12px;cursor:pointer;white-space:nowrap;font-family:inherit}',
      '.ccs-btn:hover:not(:disabled){border-color:var(--dsw-alias-brand-primary)}',
      '.ccs-btn:disabled{opacity:.5;cursor:default}',
      '.ccs-btn.primary{background:var(--dsw-alias-button-primary-fill);border-color:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground)}',
      '.ccs-btn.primary:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover);border-color:var(--dsw-alias-button-primary-hover)}',
      '.ccs-hint{font-size:11px;line-height:1.55;color:var(--dsw-alias-label-secondary)}',
      '.ccs-hint code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10.5px}',
      '.ccs-toolbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center}',
      '.ccs-search{width:200px;flex:none}',
      '.ccs-count{font-size:11px;color:var(--dsw-alias-label-secondary);margin-left:auto;font-variant-numeric:tabular-nums}',
      '.ccs-list{max-height:320px;overflow:auto;border-top:1px solid var(--dsw-alias-border-l1);margin-top:2px;padding-top:4px}',
      '.ccs-item{display:flex;align-items:center;gap:8px;padding:5px 6px;border-radius:6px;cursor:pointer}',
      '.ccs-item:hover{background:var(--dsw-alias-bg-layer-2)}',
      '.ccs-item .ccs-check{width:14px;height:14px;flex:none;accent-color:var(--dsw-alias-brand-primary)}',
      '.ccs-item .ccs-name{font-size:12.5px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.ccs-item code{margin-left:auto;font-size:10.5px;color:var(--dsw-alias-label-secondary);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.ccs-badge{font-size:10px;padding:1px 6px;border-radius:999px;color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent);flex:none}',
      '.ccs-notice{font-size:12px;padding:6px 10px;border-radius:8px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);line-height:1.5}',
      '.ccs-notice.err{color:#e5484d;border-color:color-mix(in srgb,#e5484d 40%,transparent)}',
      '.ccs-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}',
    ].join('\n')

    function setsEqual(a, b) {
      if (a.size !== b.size) return false
      for (const value of a) if (!b.has(value)) return false
      return true
    }

    async function readJsonResponse(response) {
      let body = null
      try {
        body = await response.json()
      } catch (error) {
        body = null
      }
      if (!response.ok || !body) {
        throw new Error((body && body.error) || '请求失败（HTTP ' + response.status + '）')
      }
      return body
    }

    function SettingsPanel() {
      const [payload, setPayload] = useState(null)
      const [hidden, setHidden] = useState(null)
      const [loading, setLoading] = useState(true)
      const [busy, setBusy] = useState('')
      const [notice, setNotice] = useState(null)
      const [search, setSearch] = useState('')
      const [keyDraft, setKeyDraft] = useState('')
      const [planDraft, setPlanDraft] = useState('individual-go')
      const [widgetDraft, setWidgetDraft] = useState(true)
      const [refreshDraft, setRefreshDraft] = useState('60')
      const [topInsetDraft, setTopInsetDraft] = useState(String(TOP_INSET.default))

      const load = useCallback(async () => {
        setLoading(true)
        setNotice(null)
        try {
          const response = await fetch(SETTINGS_API, {
            headers: { accept: 'application/json' },
            cache: 'no-store',
          })
          const body = await readJsonResponse(response)
          setPayload(body)
          setHidden(new Set(body.values.hiddenModels))
          setPlanDraft(body.values.plan)
          setWidgetDraft(body.values.usageWidget !== false)
          setRefreshDraft(String(body.values.usageRefreshSeconds || 60))
          setTopInsetDraft(String(body.values.usageTopInset ?? TOP_INSET.default))
        } catch (error) {
          setNotice({ kind: 'err', text: '读取设置失败：' + error.message })
        } finally {
          setLoading(false)
        }
      }, [])

      useEffect(() => {
        load()
      }, [load])

      const saveKey = async () => {
        const value = keyDraft.trim()
        if (!value) {
          setNotice({ kind: 'err', text: '请输入 API key（以 user_ 开头）' })
          return
        }
        setBusy('key')
        try {
          const body = await readJsonResponse(await fetch(SETTINGS_API, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ apiKey: value, revision: payload ? payload.revision : undefined }),
          }))
          setPayload(body)
          setKeyDraft('')
          setNotice({ kind: 'ok', text: 'API key 已保存，新的请求会立即使用它。' })
        } catch (error) {
          setNotice({ kind: 'err', text: '保存失败：' + error.message })
        } finally {
          setBusy('')
        }
      }

      const saveOptions = async () => {
        const seconds = Number(refreshDraft)
        if (!Number.isInteger(seconds) || seconds < 15 || seconds > 3600) {
          setNotice({ kind: 'err', text: '刷新间隔必须是 15–3600 的整数秒' })
          return
        }
        const inset = Number(topInsetDraft)
        if (!validTopInset(inset)) {
          setNotice({ kind: 'err', text: '顶部避让高度必须是 40–200 的整数像素' })
          return
        }
        setBusy('options')
        try {
          const body = await readJsonResponse(await fetch(SETTINGS_API, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              plan: planDraft,
              usageWidget: widgetDraft,
              usageRefreshSeconds: seconds,
              usageTopInset: inset,
              revision: payload ? payload.revision : undefined,
            }),
          }))
          setPayload(body)
          const known = new Set(body.catalog.models.map((model) => model.id))
          setHidden((current) => new Set([...(current || [])].filter((id) => known.has(id))))
          window.dispatchEvent(new CustomEvent(WIDGET_SETTINGS_EVENT, { detail: { enabled: body.values.usageWidget !== false, topInset: body.values.usageTopInset } }))
          setNotice({ kind: 'ok', text: '套餐与悬浮窗设置已保存。' })
        } catch (error) {
          setNotice({ kind: 'err', text: '保存失败：' + error.message })
        } finally {
          setBusy('')
        }
      }

      const saveModels = async () => {
        setBusy('models')
        try {
          const body = await readJsonResponse(await fetch(SETTINGS_API, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              hiddenModels: [...hidden],
              revision: payload ? payload.revision : undefined,
            }),
          }))
          setPayload(body)
          setHidden(new Set(body.values.hiddenModels))
          setNotice({ kind: 'ok', text: '模型展示设置已保存，模型选择器已刷新。' })
        } catch (error) {
          setNotice({ kind: 'err', text: '保存失败：' + error.message })
        } finally {
          setBusy('')
        }
      }

      const refreshCatalog = async () => {
        setBusy('refresh')
        try {
          const body = await readJsonResponse(await fetch(MODELS_REFRESH_API, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: '{}',
          }))
          setPayload(body)
          const known = new Set(body.catalog.models.map((model) => model.id))
          setHidden((current) => new Set([...(current || [])].filter((id) => known.has(id))))
          setNotice({ kind: 'ok', text: '已从 Command Code 重新拉取模型目录（' + body.catalog.total + ' 个模型）。' })
        } catch (error) {
          setNotice({ kind: 'err', text: '刷新失败：' + error.message })
        } finally {
          setBusy('')
        }
      }

      if (loading && !payload) {
        return h('div', { className: 'ccs-root' },
          h('style', null, SETTINGS_CSS),
          h('h2', { className: 'ccs-title' }, 'Command Code'),
          h('p', { className: 'ccs-sub' }, '正在读取设置…'),
        )
      }

      const models = payload ? payload.catalog.models : []
      const savedHidden = new Set(payload ? payload.values.hiddenModels : [])
      const currentHidden = hidden || new Set()
      const dirty = !setsEqual(currentHidden, savedHidden)
      const visibleCount = models.filter((model) => !currentHidden.has(model.id)).length
      const keyword = search.trim().toLowerCase()
      const shown = keyword
        ? models.filter((model) => (model.id + ' ' + model.name).toLowerCase().includes(keyword))
        : models
      const sourceLabel = payload
        ? { settings: '设置页保存的 key', env: '环境变量', cli: 'CLI 登录文件（~/.commandcode/auth.json）', none: '未配置' }[payload.key.source] || payload.key.source
        : ''
      const optionsDirty = Boolean(payload) && (
        planDraft !== payload.values.plan ||
        widgetDraft !== (payload.values.usageWidget !== false) ||
        Number(refreshDraft) !== (payload.values.usageRefreshSeconds || 60) ||
        Number(topInsetDraft) !== (payload.values.usageTopInset ?? TOP_INSET.default)
      )

      const toggle = (id) => {
        const next = new Set(currentHidden)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        setHidden(next)
      }

      return h('div', { className: 'ccs-root' },
        h('style', null, SETTINGS_CSS),
        h('div', null,
          h('h2', { className: 'ccs-title' }, 'Command Code'),
          h('p', { className: 'ccs-sub' }, '这里管理 Go 订阅的 API key，以及哪些模型会出现在模型选择器中。'),
        ),
        notice ? h('div', { className: 'ccs-notice' + (notice.kind === 'err' ? ' err' : '') }, notice.text) : null,

        h('section', { className: 'ccs-card' },
          h('div', { className: 'ccs-card-head' },
            h('div', { className: 'ccs-card-title' }, 'API Key'),
            h('span', { className: 'ccs-badge' }, payload && payload.key.set ? '已配置' : '未配置'),
          ),
          h('div', { className: 'ccs-field' },
            h('input', {
              className: 'ccs-input',
              type: 'password',
              autoComplete: 'off',
              spellCheck: false,
              placeholder: payload && payload.key.set ? '已保存，留空保持不变' : 'user_...',
              value: keyDraft,
              onChange: (event) => setKeyDraft(event.target.value),
              onKeyDown: (event) => {
                if (event.key === 'Enter') saveKey()
              },
            }),
            h('button', {
              className: 'ccs-btn primary',
              type: 'button',
              disabled: busy === 'key' || !keyDraft.trim(),
              onClick: saveKey,
            }, busy === 'key' ? '保存中…' : '保存'),
          ),
          h('div', { className: 'ccs-hint' }, '当前来源：' + sourceLabel + '。key 只写入 Host 的 ~/.dsh 设置文件（权限 0600），不会返回浏览器页面。'),
          h('div', { className: 'ccs-hint' }, '留空则继续使用现有 key（Settings 或环境变量或 CLI 登录文件）。'),
        ),

        h('section', { className: 'ccs-card' },
          h('div', { className: 'ccs-card-head' },
            h('div', { className: 'ccs-card-title' }, '套餐与悬浮窗'),
          ),
          h('div', { className: 'ccs-field ccs-toolbar' },
            h('label', { className: 'ccs-hint' }, '套餐'),
            h('select', {
              className: 'ccs-input',
              style: { flex: '0 0 190px' },
              value: planDraft,
              onChange: (event) => setPlanDraft(event.target.value),
            }, (payload ? payload.plans : ['individual-go']).map((plan) =>
              h('option', { key: plan, value: plan }, plan))),
            h('label', { className: 'ccs-hint', style: { display: 'flex', alignItems: 'center', gap: '6px' } },
              h('input', {
                type: 'checkbox',
                className: 'ccs-check',
                checked: widgetDraft,
                onChange: (event) => setWidgetDraft(event.target.checked),
              }),
              '显示用量悬浮窗'),
            h('label', { className: 'ccs-hint', style: { display: 'flex', alignItems: 'center', gap: '6px' } },
              '刷新间隔（秒）',
              h('input', {
                className: 'ccs-input',
                style: { flex: '0 0 84px' },
                type: 'number',
                min: 15,
                max: 3600,
                value: refreshDraft,
                onChange: (event) => setRefreshDraft(event.target.value),
              })),
            h('label', { className: 'ccs-hint', style: { display: 'flex', alignItems: 'center', gap: '6px' } },
              '顶部避让高度（像素）',
              h('input', {
                className: 'ccs-input',
                style: { flex: '0 0 84px' },
                type: 'number',
                min: TOP_INSET.min,
                max: TOP_INSET.max,
                step: 1,
                value: topInsetDraft,
                onChange: (event) => setTopInsetDraft(event.target.value),
              })),
            h('button', {
              className: 'ccs-btn primary',
              type: 'button',
              disabled: !optionsDirty || busy === 'options',
              onClick: saveOptions,
            }, busy === 'options' ? '保存中…' : '保存'),
          ),
          h('div', { className: 'ccs-hint' }, '切换套餐会同时改变模型目录的过滤结果；悬浮窗开关和顶部避让高度保存后立即生效。'),
        ),

        h('section', { className: 'ccs-card' },
          h('div', { className: 'ccs-card-head' },
            h('div', { className: 'ccs-card-title' }, '模型选择器展示'),
            h('span', { className: 'ccs-count' }, '显示 ' + visibleCount + ' / ' + models.length + ' 个模型'),
          ),
          h('div', { className: 'ccs-toolbar' },
            h('input', {
              className: 'ccs-input ccs-search',
              type: 'search',
              placeholder: '搜索模型名称或 id',
              value: search,
              onChange: (event) => setSearch(event.target.value),
            }),
            h('button', { className: 'ccs-btn', type: 'button', onClick: () => setHidden(new Set()) }, '全部显示'),
            h('button', {
              className: 'ccs-btn',
              type: 'button',
              onClick: () => setHidden(new Set(models.slice(1).map((model) => model.id))),
              disabled: models.length < 2,
            }, '只保留第一个'),
            h('button', {
              className: 'ccs-btn',
              type: 'button',
              disabled: busy === 'refresh',
              onClick: refreshCatalog,
            }, busy === 'refresh' ? '刷新中…' : '刷新模型列表'),
          ),
          h('div', { className: 'ccs-hint' }, '取消勾选即可把模型从模型选择器里隐藏；新目录里出现的模型默认显示。目录版本：' + (payload && payload.catalog.version ? payload.catalog.version : '未知')),
          h('div', { className: 'ccs-list' },
            shown.length === 0
              ? h('div', { className: 'ccs-hint' }, '没有匹配的模型。')
              : shown.map((model) => h('label', { className: 'ccs-item', key: model.id },
                  h('input', {
                    className: 'ccs-check',
                    type: 'checkbox',
                    checked: !currentHidden.has(model.id),
                    onChange: () => toggle(model.id),
                  }),
                  h('span', { className: 'ccs-name' }, model.name),
                  model.image ? h('span', { className: 'ccs-badge' }, '图片') : null,
                  h('code', null, model.id),
                )),
          ),
          h('div', { className: 'ccs-foot' },
            h('span', { className: 'ccs-hint' }, dirty ? '有未保存的修改' : '展示设置已保存'),
            h('button', {
              className: 'ccs-btn primary',
              type: 'button',
              disabled: !dirty || busy === 'models' || visibleCount === 0,
              onClick: saveModels,
            }, busy === 'models' ? '保存中…' : '保存展示设置'),
          ),
        ),
      )
    }

    function apply(ctx) {
      ctx.slots.inject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay',
        id: 'commandcode-usage',
        order: 30,
      }, UsageWindow))

      ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section',
        id: 'commandcode',
        order: 45,
        label: 'Command Code',
      }, SettingsPanel))
    }

    exports.inject = ['slots']
    exports.apply = apply
    return module.exports
  },
})

import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle, ArrowLeft, ArrowUpDown, BarChart3, Building2, CalendarDays, Check, ChevronDown,
  CircleDollarSign, Database, Edit3, Filter, LogOut, Plus, RefreshCw, Search, Settings,
  ShieldAlert, ShieldCheck, Trash2, Users, Wallet, X
} from 'lucide-react'
import { api, clearSession, getSession, setSession } from './api'

const AUTHOR = 'Овчинникова Иоанна · КЭ-205'
const ROLE_LABELS = { app_user: 'Пользователь', app_admin: 'Администратор' }
const fmt = n => new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(Number(n))
const today = () => {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
const dateRu = s => new Date(`${s}T00:00:00`).toLocaleDateString('ru-RU')
const emptyRateForm = { currency_id: '', source_id: '', rate: '', rate_date: today(), note: '' }
const errorText = err => err?.code ? `${err.message} (SQLSTATE ${err.code})` : (err?.message || 'Неизвестная ошибка')

function normalizePath(pathname) {
  if (pathname === '/login' || pathname === '/admin') return pathname
  return '/'
}

function useRouter() {
  const [path, setPath] = useState(() => normalizePath(window.location.pathname))
  useEffect(() => {
    const onPop = () => setPath(normalizePath(window.location.pathname))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  function navigate(to, { replace = false } = {}) {
    if (window.location.pathname === to) return
    if (replace) window.history.replaceState(null, '', to)
    else window.history.pushState(null, '', to)
    setPath(to)
  }
  return [path, navigate]
}

function Brand({ inverse = false }) {
  return <div className={`brand${inverse ? ' inverse' : ''}`}><div className="brand-icon">₽</div><span>курс<span className="brand-dot">.</span></span></div>
}

function ErrorAlert({ message, onClose }) {
  if (!message) return null
  return <div className="alert-error"><span>{message}</span><button type="button" onClick={onClose}><X size={16}/></button></div>
}

function Toast({ children }) {
  return <div className="toast"><Check size={16}/>{children}</div>
}

function Login({ onLogin }) {
  const [login, setLogin] = useState('demo')
  const [password, setPassword] = useState('demo123')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!login.trim() || !password) { setError('Введите логин и пароль'); return }
    setBusy(true)
    try {
      const data = await api.login(login.trim(), password)
      setSession(data)
      onLogin(data.user)
    } catch (err) {
      setError(err.message || 'Не удалось выполнить вход')
    } finally {
      setBusy(false)
    }
  }

  return <div className="login-shell">
    <div className="login-brand"><Brand inverse /></div>
    <form className="login-card" onSubmit={submit} noValidate>
      <div className="login-symbol"><ShieldCheck size={24}/></div>
      <div className="eyebrow">ДОБРО ПОЖАЛОВАТЬ</div>
      <h2>Вход в систему</h2>
      <p className="muted">Введите учётные данные для продолжения.</p>
      <label>Логин<input value={login} onChange={e => setLogin(e.target.value)} autoComplete="username" required/></label>
      <label>Пароль<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required/></label>
      {error && <div className="error">{error}</div>}
      <button className="btn primary full" disabled={busy}>{busy ? 'Выполняется вход…' : 'Войти'}</button>
      <div className="demo-hint">
        <b>Демо-доступ</b>
        <span>Пользователь: demo · demo123</span>
        <span>Администратор: admin · admin123</span>
      </div>
    </form>
    <div className="login-copyright">{AUTHOR} · Защищённый доступ · JWT-аутентификация</div>
  </div>
}

function RateModal({ item, currencies, sources, onClose, onSave }) {
  const [form, setForm] = useState(item ? {
    currency_id: String(item.currency_id),
    source_id: String(item.source_id),
    rate: String(item.rate),
    rate_date: item.rate_date,
    note: item.note || ''
  } : emptyRateForm)
  const [error, setError] = useState('')
  const change = (key, value) => setForm(f => ({ ...f, [key]: value }))

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!form.currency_id) { setError('Выберите валюту из справочника'); return }
    if (!form.source_id) { setError('Выберите источник данных из справочника'); return }
    if (form.rate === '' || !Number.isFinite(Number(form.rate))) { setError('Введите числовое значение курса'); return }
    if (!form.rate_date) { setError('Укажите дату курса'); return }
    if (form.note.trim().length > 200) { setError('Примечание не должно превышать 200 символов'); return }
    try {
      await onSave({
        currency_id: Number(form.currency_id),
        source_id: Number(form.source_id),
        rate: Number(form.rate),
        rate_date: form.rate_date,
        note: form.note.trim() || null
      })
      onClose()
    } catch (err) {
      setError(errorText(err))
    }
  }

  return <div className="overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <form className="modal" onSubmit={submit} noValidate>
      <div className="modal-head">
        <div>
          <div className="eyebrow">УПРАВЛЕНИЕ ДАННЫМИ</div>
          <h2>{item ? 'Редактирование курса' : 'Новая запись курса'}</h2>
        </div>
        <button type="button" className="icon-button" onClick={onClose}><X size={18}/></button>
      </div>
      <p className="muted">Заполните поля записи. Уникальность пары «валюта — источник — дата» и положительность курса дополнительно проверяются базой данных.</p>
      <div className="form-row">
        <label>Валюта
          <select value={form.currency_id} onChange={e => change('currency_id', e.target.value)} required>
            <option value="">Выберите валюту</option>
            {currencies.map(c => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
          </select>
        </label>
        <label>Источник данных
          <select value={form.source_id} onChange={e => change('source_id', e.target.value)} required>
            <option value="">Выберите источник</option>
            {sources.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
      </div>
      <div className="form-row">
        <label>Курс к рублю<input type="number" step="0.0001" placeholder="Например, 91.25" value={form.rate} onChange={e => change('rate', e.target.value)} required/></label>
        <label>Дата курса<input type="date" value={form.rate_date} onChange={e => change('rate_date', e.target.value)} required/></label>
      </div>
      <label>Примечание (необязательно)<input maxLength="200" placeholder="Источник или комментарий к записи" value={form.note} onChange={e => change('note', e.target.value)}/></label>
      {error && <div className="error">{error}</div>}
      <div className="modal-actions">
        <button type="button" className="btn secondary" onClick={onClose}>Отмена</button>
        <button className="btn primary"><Check size={16}/>{item ? 'Сохранить изменения' : 'Добавить запись'}</button>
      </div>
    </form>
  </div>
}

function LookupModal({ type, item, onClose, onSave }) {
  const [form, setForm] = useState(type === 'currency'
    ? { code: item?.code || '', name: item?.name || '', symbol: item?.symbol || '' }
    : { name: item?.name || '', description: item?.description || '' })
  const [error, setError] = useState('')
  const change = (key, value) => setForm(f => ({ ...f, [key]: value }))
  const isCurrency = type === 'currency'

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (isCurrency) {
      const code = form.code.trim().toUpperCase()
      if (!/^[A-Z]{3}$/.test(code)) { setError('Код валюты должен состоять из трёх латинских букв (например, USD)'); return }
      if (!form.name.trim()) { setError('Введите название валюты'); return }
      if (!form.symbol.trim()) { setError('Укажите символ валюты'); return }
      try {
        await onSave({ code, name: form.name.trim(), symbol: form.symbol.trim() })
        onClose()
      } catch (err) {
        setError(errorText(err))
      }
    } else {
      if (!form.name.trim()) { setError('Введите название источника'); return }
      if (form.description.trim().length > 200) { setError('Описание не должно превышать 200 символов'); return }
      try {
        await onSave({ name: form.name.trim(), description: form.description.trim() || null })
        onClose()
      } catch (err) {
        setError(errorText(err))
      }
    }
  }

  return <div className="overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <form className="modal" onSubmit={submit} noValidate>
      <div className="modal-head">
        <div>
          <div className="eyebrow">АДМИНИСТРИРОВАНИЕ</div>
          <h2>{item ? (isCurrency ? 'Редактирование валюты' : 'Редактирование источника') : (isCurrency ? 'Новая валюта' : 'Новый источник')}</h2>
        </div>
        <button type="button" className="icon-button" onClick={onClose}><X size={18}/></button>
      </div>
      <p className="muted">Изменения справочника сразу отражаются в выпадающих списках основной страницы. Справочник доступен для изменения только администратору.</p>
      {isCurrency ? <>
        <div className="form-row">
          <label>Код<input maxLength="3" placeholder="USD" value={form.code} onChange={e => change('code', e.target.value.toUpperCase())}/></label>
          <label>Символ<input maxLength="8" placeholder="$" value={form.symbol} onChange={e => change('symbol', e.target.value)}/></label>
        </div>
        <label>Название<input maxLength="64" placeholder="Доллар США" value={form.name} onChange={e => change('name', e.target.value)}/></label>
      </> : <>
        <label>Название<input maxLength="64" placeholder="Название источника" value={form.name} onChange={e => change('name', e.target.value)}/></label>
        <label>Описание<input maxLength="200" placeholder="Краткое описание источника" value={form.description} onChange={e => change('description', e.target.value)}/></label>
      </>}
      {error && <div className="error">{error}</div>}
      <div className="modal-actions">
        <button type="button" className="btn secondary" onClick={onClose}>Отмена</button>
        <button className="btn primary"><Check size={16}/>{item ? 'Сохранить' : 'Добавить'}</button>
      </div>
    </form>
  </div>
}

function Stats({ rates, currencies, sources }) {
  const latestDate = rates.length ? [...rates].sort((a, b) => b.rate_date.localeCompare(a.rate_date))[0].rate_date : ''
  return <section className="stat-grid">
    <div className="stat-card">
      <div className="stat-top"><span>Записей в базе</span><div className="stat-icon blue"><BarChart3 size={17}/></div></div>
      <strong>{rates.length}</strong><small>Всего сохранённых курсов</small>
    </div>
    <div className="stat-card">
      <div className="stat-top"><span>Валют в справочнике</span><div className="stat-icon violet"><CircleDollarSign size={17}/></div></div>
      <strong>{currencies.length}</strong><small>Доступно для учёта</small>
    </div>
    <div className="stat-card">
      <div className="stat-top"><span>Источников данных</span><div className="stat-icon amber"><Building2 size={17}/></div></div>
      <strong>{sources.length}</strong><small>Справочник rate_sources</small>
    </div>
    <div className="stat-card">
      <div className="stat-top"><span>Последнее обновление</span><div className="stat-icon green"><RefreshCw size={17}/></div></div>
      <strong className="date-stat">{latestDate ? dateRu(latestDate) : '—'}</strong><small>По данным основной таблицы</small>
    </div>
  </section>
}

function RatesView({ rates, currencies, sources, onRefresh, loading, onAdd, onEdit, onDelete }) {
  const [query, setQuery] = useState('')
  const [currencyFilter, setCurrencyFilter] = useState('all')
  const [sort, setSort] = useState({ key: 'rate_date', dir: 'desc' })
  const [selectedId, setSelectedId] = useState(null)
  const openRow = rate => {
    setSelectedId(rate.id)
    onEdit(rate)
  }
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return [...rates]
      .filter(r => (currencyFilter === 'all' || String(r.currency_id) === currencyFilter)
        && (!q || `${r.currencies?.code} ${r.currencies?.name} ${r.rate_sources?.name} ${r.note || ''}`.toLowerCase().includes(q)))
      .sort((a, b) => {
        const pick = r => sort.key === 'code' ? r.currencies?.code : sort.key === 'source' ? r.rate_sources?.name : r[sort.key]
        const av = pick(a), bv = pick(b)
        const cmp = typeof av === 'number' ? av - bv : String(av ?? '').localeCompare(String(bv ?? ''), 'ru')
        return sort.dir === 'asc' ? cmp : -cmp
      })
  }, [rates, query, currencyFilter, sort])
  const sortBy = key => setSort(s => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' }))

  return <>
    <section className="page-heading">
      <div>
        <div className="eyebrow">МОНИТОРИНГ ВАЛЮТНЫХ ДАННЫХ</div>
        <h1>Курсы валют</h1>
        <p>Просматривайте, добавляйте и редактируйте записи о курсах валют.</p>
      </div>
      <button className="btn primary" onClick={onAdd}><Plus size={17}/>Добавить курс</button>
    </section>
    <Stats rates={rates} currencies={currencies} sources={sources}/>
    <section className="table-card">
      <div className="table-heading">
        <div><h2>Основная таблица</h2><p>Данные о курсах валют из PostgreSQL</p></div>
        <button className="btn outline" onClick={onRefresh}><RefreshCw size={15} className={loading ? 'spin' : ''}/>Обновить</button>
      </div>
      <div className="toolbar">
        <div className="search-box"><Search size={16}/><input placeholder="Поиск по валюте, источнику или примечанию…" value={query} onChange={e => setQuery(e.target.value)}/></div>
        <div className="filter-box">
          <Filter size={15}/><select value={currencyFilter} onChange={e => setCurrencyFilter(e.target.value)}>
            <option value="all">Все валюты</option>
            {currencies.map(c => <option key={c.id} value={c.id}>{c.code}</option>)}
          </select><ChevronDown size={14}/>
        </div>
        <span className="result-count">Найдено: <b>{filtered.length}</b></span>
      </div>
      <div className="table-wrap">
        <table className="rates-table">
          <thead><tr>
            <th><button onClick={() => sortBy('code')}>ВАЛЮТА <ArrowUpDown size={13}/></button></th>
            <th><button onClick={() => sortBy('rate')}>КУРС К RUB <ArrowUpDown size={13}/></button></th>
            <th><button onClick={() => sortBy('rate_date')}>ДАТА <ArrowUpDown size={13}/></button></th>
            <th><button onClick={() => sortBy('source')}>ИСТОЧНИК <ArrowUpDown size={13}/></button></th>
            <th>ПРИМЕЧАНИЕ</th>
            <th className="actions-col">ДЕЙСТВИЯ</th>
          </tr></thead>
          <tbody>
            {filtered.map(r => <tr key={r.id} className={selectedId === r.id ? 'selected' : ''} onClick={e => { if (!e.target.closest('button')) openRow(r) }}>
              <td><div className="currency-cell"><div className="currency-badge">{r.currencies?.code?.slice(0, 1)}</div><div><b>{r.currencies?.code}</b><small>{r.currencies?.name}</small></div></div></td>
              <td><strong className="rate-value">{fmt(r.rate)} ₽</strong></td>
              <td>{dateRu(r.rate_date)}</td>
              <td><span className="source-tag">{r.rate_sources?.name || '—'}</span></td>
              <td><span className="note-text" title={r.note || ''}>{r.note || '—'}</span></td>
              <td><div className="actions">
                <button title="Редактировать" onClick={e => { e.stopPropagation(); openRow(r) }}><Edit3 size={15}/></button>
                <button className="danger" title="Удалить" onClick={e => { e.stopPropagation(); onDelete(r) }}><Trash2 size={15}/></button>
              </div></td>
            </tr>)}
            {!filtered.length && <tr><td colSpan="6" className="empty">{loading ? 'Загрузка данных…' : 'Записи не найдены. Измените фильтры или добавьте новый курс.'}</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="table-footer">
        <span>Показано {filtered.length} из {rates.length} записей</span>
        <span>Сортировка: {sort.key === 'rate_date' ? 'по дате' : sort.key === 'rate' ? 'по курсу' : sort.key === 'source' ? 'по источнику' : 'по валюте'} · {sort.dir === 'asc' ? 'по возрастанию' : 'по убыванию'}</span>
      </div>
    </section>
  </>
}

function DirectoryView({ currencies, sources, rates, onRefresh, loading }) {
  return <>
    <section className="page-heading">
      <div>
        <div className="eyebrow">СПРАВОЧНЫЕ ДАННЫЕ</div>
        <h1>Справочники</h1>
        <p>Валюты и источники данных, которые используются в основных записях.</p>
      </div>
      <button className="btn outline" onClick={onRefresh}><RefreshCw size={15} className={loading ? 'spin' : ''}/>Обновить</button>
    </section>
    <div className="directory-grid">
      <section className="table-card">
        <div className="table-heading">
          <div><h2>Справочник валют</h2><p>Таблица currencies</p></div>
          <span className="table-chip"><Wallet size={13}/>{currencies.length} значений</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>КОД</th><th>НАЗВАНИЕ</th><th>СИМВОЛ</th><th>ЗАПИСЕЙ КУРСА</th></tr></thead>
            <tbody>{currencies.map(c => <tr key={c.id}>
              <td><b>{c.code}</b></td><td>{c.name}</td><td className="symbol-cell">{c.symbol}</td>
              <td>{rates.filter(r => r.currency_id === c.id).length}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </section>
      <section className="table-card">
        <div className="table-heading">
          <div><h2>Справочник источников</h2><p>Таблица rate_sources</p></div>
          <span className="table-chip"><Building2 size={13}/>{sources.length} значений</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>НАЗВАНИЕ</th><th>ОПИСАНИЕ</th><th>ЗАПИСЕЙ КУРСА</th></tr></thead>
            <tbody>{sources.map(s => <tr key={s.id}>
              <td><b>{s.name}</b></td><td className="description-cell">{s.description || '—'}</td>
              <td>{rates.filter(r => r.source_id === s.id).length}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </section>
    </div>
  </>
}

function AdminPage({ currencies, sources, users, rates, loading, onRefresh }) {
  const [tab, setTab] = useState('currencies')
  const [modal, setModal] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 3000)
    return () => clearTimeout(timer)
  }, [notice])

  async function saveLookup(body) {
    if (modal.item) {
      if (modal.type === 'currency') await api.updateCurrency(modal.item.id, body)
      else await api.updateSource(modal.item.id, body)
    } else if (modal.type === 'currency') await api.createCurrency(body)
    else await api.createSource(body)
    await onRefresh()
    setNotice(modal.item ? 'Изменения сохранены' : 'Запись добавлена')
  }

  async function removeLookup(type, item) {
    const label = type === 'currency' ? `валюту ${item.code}` : `источник «${item.name}»`
    if (!confirm(`Удалить ${label}?`)) return
    setError('')
    try {
      if (type === 'currency') await api.deleteCurrency(item.id)
      else await api.deleteSource(item.id)
      await onRefresh()
      setNotice('Запись удалена')
    } catch (err) {
      setError(errorText(err))
    }
  }

  const openAdd = () => setModal({ type: tab === 'currencies' ? 'currency' : 'source', item: null })
  const openEdit = item => setModal({ type: tab === 'currencies' ? 'currency' : 'source', item })

  return <>
    <section className="page-heading">
      <div>
        <div className="eyebrow">АДМИНИСТРИРОВАНИЕ</div>
        <h1>Панель администратора</h1>
        <p>Управление справочниками и просмотр учётных записей. Раздел доступен только роли app_admin.</p>
      </div>
      <span className="admin-badge"><ShieldAlert size={15}/>Только для администратора</span>
    </section>
    {error && <ErrorAlert message={error} onClose={() => setError('')}/>}
    <div className="admin-grid">
      <section className="table-card admin-reference">
        <div className="table-heading">
          <div><h2>{tab === 'currencies' ? 'Справочник валют' : 'Справочник источников'}</h2><p>Изменение доступно только администратору</p></div>
          <button className="btn primary" onClick={openAdd}><Plus size={16}/>Добавить</button>
        </div>
        <div className="admin-tabs">
          <button className={tab === 'currencies' ? 'active' : ''} onClick={() => setTab('currencies')}>Валюты <span>{currencies.length}</span></button>
          <button className={tab === 'sources' ? 'active' : ''} onClick={() => setTab('sources')}>Источники <span>{sources.length}</span></button>
        </div>
        <div className="table-wrap">
          {tab === 'currencies' ? <table>
            <thead><tr><th>КОД</th><th>НАЗВАНИЕ</th><th>СИМВОЛ</th><th className="actions-col">ДЕЙСТВИЯ</th></tr></thead>
            <tbody>{currencies.map(c => <tr key={c.id}>
              <td><b>{c.code}</b></td><td>{c.name}</td><td className="symbol-cell">{c.symbol}</td>
              <td><div className="actions"><button title="Редактировать" onClick={() => openEdit(c)}><Edit3 size={15}/></button><button className="danger" title="Удалить" onClick={() => removeLookup('currency', c)}><Trash2 size={15}/></button></div></td>
            </tr>)}</tbody>
          </table> : <table>
            <thead><tr><th>НАЗВАНИЕ</th><th>ОПИСАНИЕ</th><th className="actions-col">ДЕЙСТВИЯ</th></tr></thead>
            <tbody>{sources.map(s => <tr key={s.id}>
              <td><b>{s.name}</b></td><td className="description-cell">{s.description || '—'}</td>
              <td><div className="actions"><button title="Редактировать" onClick={() => openEdit(s)}><Edit3 size={15}/></button><button className="danger" title="Удалить" onClick={() => removeLookup('source', s)}><Trash2 size={15}/></button></div></td>
            </tr>)}</tbody>
          </table>}
        </div>
      </section>
      <aside className="admin-side">
        <section className="table-card">
          <div className="table-heading">
            <div><h2>Пользователи</h2><p>Таблица auth.users</p></div>
            <span className="table-chip"><Users size={13}/>{users.length}</span>
          </div>
          <div className="admin-users">
            {users.map(u => <div className="admin-user" key={u.id}>
              <div className="user-avatar">{(u.name || u.login || 'П').slice(0, 1).toUpperCase()}</div>
              <div className="admin-user-info"><b>{u.name || u.login}</b><small>@{u.login}</small></div>
              <span className={`role-pill ${u.role}`}>{ROLE_LABELS[u.role] || u.role}</span>
            </div>)}
          </div>
        </section>
        <section className="admin-note">
          <div className="note-icon"><Database size={17}/></div>
          <b>Разграничение доступа</b>
          <p>Обычный пользователь (app_user) управляет только курсами. Справочники доступны для изменения роли app_admin. Пароли хранятся в виде bcrypt-хешей и не передаются в интерфейс.</p>
          <span>POSTGRESQL RLS · POSTGREST JWT</span>
        </section>
        <section className="admin-note light">
          <b>Данные проекта</b>
          <p>Таблиц: 4 · валют: {currencies.length} · источников: {sources.length} · курсов: {rates.length}.</p>
          <span>auth.users · currencies · rate_sources · exchange_rates</span>
        </section>
      </aside>
    </div>
    {modal && <LookupModal type={modal.type} item={modal.item} onClose={() => setModal(null)} onSave={saveLookup}/>}
    {notice && <Toast>{notice}</Toast>}
  </>
}

function ForbiddenPage({ user, onHome }) {
  return <div className="forbidden-page">
    <div className="login-brand"><Brand inverse /></div>
    <div className="forbidden-card">
      <div className="forbidden-icon"><ShieldAlert size={30}/></div>
      <div className="forbidden-code">403</div>
      <h1>Доступ запрещён</h1>
      <p>Страница администратора доступна только пользователям с ролью <b>app_admin</b>.</p>
      <p className="forbidden-user">Вы вошли как <b>{user.login}</b> · роль <b>{ROLE_LABELS[user.role] || user.role}</b></p>
      <button className="btn primary" onClick={onHome}><ArrowLeft size={16}/>Вернуться на главную</button>
    </div>
    <div className="login-copyright">{AUTHOR} · КУРС. · Учебный проект</div>
  </div>
}

function Shell({ user, path, view, onNavigate, onViewChange, onLogout, children }) {
  const title = path === '/admin' ? 'Администрирование' : view === 'rates' ? 'Курсы валют' : 'Справочники'
  const go = (to, nextView) => {
    if (nextView) onViewChange(nextView)
    onNavigate(to)
  }
  return <div className="app-shell">
    <aside className="sidebar">
      <Brand />
      <div className="nav-caption">РАБОЧЕЕ ПРОСТРАНСТВО</div>
      <button className={`nav-item ${path === '/' && view === 'rates' ? 'active' : ''}`} onClick={() => go('/', 'rates')}><BarChart3 size={18}/>Курсы валют</button>
      <button className={`nav-item ${path === '/' && view === 'directory' ? 'active' : ''}`} onClick={() => go('/', 'directory')}><Wallet size={18}/>Справочники</button>
      {user.role === 'app_admin' && <button className={`nav-item ${path === '/admin' ? 'active' : ''}`} onClick={() => go('/admin')}><Settings size={18}/>Администрирование</button>}
      <div className="sidebar-bottom">
        <div className="sidebar-note">
          <div className="note-icon"><ShieldCheck size={17}/></div>
          <b>Данные защищены</b>
          <p>Доступ к операциям — после входа. Роль пользователя определяет доступные разделы.</p>
          <span>JWT · POSTGREST API</span>
        </div>
        <div className="user-row">
          <div className="user-avatar">{(user.name || user.login || 'П').slice(0, 1).toUpperCase()}</div>
          <div className="user-info"><b>{user.name || user.login}</b><small>{ROLE_LABELS[user.role] || user.role}</small></div>
          <button className="logout" title="Выйти" onClick={onLogout}><LogOut size={17}/></button>
        </div>
      </div>
    </aside>
    <main className="main">
      <header className="topbar">
        <div><span className="muted">Рабочее пространство</span><span className="slash"> / </span><b>{title}</b></div>
        <div className="top-right">
          <span className={`role-pill ${user.role}`}><ShieldCheck size={13}/>{ROLE_LABELS[user.role] || user.role}</span>
          <span className="secure"><ShieldCheck size={14}/> Защищённое соединение</span>
          <span className="today"><CalendarDays size={14}/>{new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
        </div>
      </header>
      {children}
      <footer className="footer">
        <span>{AUTHOR}</span>
        <span>КУРС. <i>·</i> React · PostgreSQL · PostgREST · JWT</span>
      </footer>
    </main>
  </div>
}

function App() {
  const [path, navigate] = useRouter()
  const [user, setUser] = useState(getSession)
  const [view, setView] = useState('rates')
  const [rates, setRates] = useState([])
  const [currencies, setCurrencies] = useState([])
  const [sources, setSources] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [modal, setModal] = useState(null)
  const [notice, setNotice] = useState('')

  async function load() {
    if (!user) return
    setLoading(true)
    setError('')
    try {
      const [c, s, r, u] = await Promise.all([
        api.currencies(),
        api.sources(),
        api.rates(),
        user.role === 'app_admin' ? api.users() : Promise.resolve([])
      ])
      setCurrencies(c)
      setSources(s)
      setRates(r)
      if (user.role === 'app_admin') setUsers(u)
    } catch (err) {
      setError(`${err.message} Проверьте, что PostgreSQL и PostgREST запущены.`)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { if (user) load() }, [user])

  useEffect(() => {
    if (!user) {
      if (path !== '/login') navigate('/login', { replace: true })
    } else if (path === '/login') {
      navigate('/', { replace: true })
    }
  }, [user, path])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 3000)
    return () => clearTimeout(timer)
  }, [notice])

  async function saveRate(body) {
    if (modal?.item) await api.updateRate(modal.item.id, body)
    else await api.createRate(body)
    setModal(null)
    await load()
    setNotice(modal?.item ? 'Изменения сохранены' : 'Запись добавлена')
  }

  async function removeRate(item) {
    if (!confirm(`Удалить курс ${item.currencies?.code} от ${dateRu(item.rate_date)}?`)) return
    try {
      await api.deleteRate(item.id)
      await load()
      setNotice('Запись удалена')
    } catch (err) {
      setError(errorText(err))
    }
  }

  function handleLogin(userData) {
    setUser(userData)
    navigate('/', { replace: true })
  }

  function logout() {
    clearSession()
    setUser(null)
    setRates([])
    setCurrencies([])
    setSources([])
    setUsers([])
    setView('rates')
    navigate('/login', { replace: true })
  }

  if (!user) return <Login onLogin={handleLogin}/>

  if (path === '/login') return null

  if (path === '/admin' && user.role !== 'app_admin') {
    return <ForbiddenPage user={user} onHome={() => navigate('/', { replace: true })}/>
  }

  return <Shell user={user} path={path} view={view} onNavigate={navigate} onViewChange={setView} onLogout={logout}>
    {error && <ErrorAlert message={error} onClose={() => setError('')}/>}
    {path === '/admin' ? <AdminPage currencies={currencies} sources={sources} users={users} rates={rates} loading={loading} onRefresh={load}/> : view === 'rates'
      ? <RatesView rates={rates} currencies={currencies} sources={sources} onRefresh={load} loading={loading} onAdd={() => setModal({ item: null })} onEdit={r => setModal({ item: r })} onDelete={removeRate}/>
      : <DirectoryView currencies={currencies} sources={sources} rates={rates} onRefresh={load} loading={loading}/>}
    {modal && <RateModal item={modal.item} currencies={currencies} sources={sources} onClose={() => setModal(null)} onSave={saveRate}/>}
    {notice && <Toast>{notice}</Toast>}
  </Shell>
}

export default App

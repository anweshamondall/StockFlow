import { useEffect, useState, useCallback } from 'react'
import { Plus, Search, Edit, Trash2, Users, X, Mail, Phone, MapPin } from 'lucide-react'
import { customersApi } from '../api'
import toast from 'react-hot-toast'

const EMPTY_FORM = { name: '', email: '', phone: '', address: '' }

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <h2 className="font-semibold text-white">{title}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={18} /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

function CustomerForm({ initial, onSubmit, onCancel, loading }) {
  const [form, setForm] = useState(initial || EMPTY_FORM)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit(form)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label">Full Name *</label>
        <input className="input" value={form.name} onChange={e => set('name', e.target.value)} required placeholder="Anwesha Mondal" />
      </div>
      <div>
        <label className="label">Email *</label>
        <input className="input" type="email" value={form.email} onChange={e => set('email', e.target.value)} required placeholder="anwesha@example.com" />
      </div>
      <div>
        <label className="label">Phone</label>
        <input className="input" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+91 98765 43210" />
      </div>
      <div>
        <label className="label">Address</label>
        <textarea className="input resize-none" rows={2} value={form.address} onChange={e => set('address', e.target.value)} placeholder="123 Main St, Jaipur" />
      </div>
      <div className="flex gap-3 pt-2">
        <button type="submit" className="btn-primary flex-1 justify-center" disabled={loading}>
          {loading ? 'Saving...' : initial ? 'Save Changes' : 'Add Customer'}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
      </div>
    </form>
  )
}

export default function Customers() {
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [editCustomer, setEditCustomer] = useState(null)
  const [saving, setSaving] = useState(false)

  const fetchCustomers = useCallback(async () => {
    setLoading(true)
    try {
      const params = {}
      if (search) params.search = search
      const r = await customersApi.list(params)
      setCustomers(r.data)
    } catch {
      toast.error('Failed to load customers')
    } finally {
      setLoading(false)
    }
  }, [search])

  useEffect(() => { fetchCustomers() }, [fetchCustomers])

  const handleCreate = async (data) => {
    setSaving(true)
    try {
      await customersApi.create(data)
      toast.success('Customer added!')
      setShowAdd(false)
      fetchCustomers()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create customer')
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (data) => {
    setSaving(true)
    try {
      await customersApi.update(editCustomer.id, data)
      toast.success('Customer updated!')
      setEditCustomer(null)
      fetchCustomers()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update customer')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id, name) => {
    if (!confirm(`Delete "${name}"? This will also remove their orders.`)) return
    try {
      await customersApi.delete(id)
      toast.success('Customer deleted')
      fetchCustomers()
    } catch {
      toast.error('Failed to delete customer')
    }
  }

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Customers</h1>
          <p className="text-slate-500 text-sm mt-1">{customers.length} customers</p>
        </div>
        <button className="btn-primary" onClick={() => setShowAdd(true)}>
          <Plus size={16} /> Add Customer
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          className="input pl-9"
          placeholder="Search by name or email..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800">
                <th className="text-left px-4 py-3 text-xs text-slate-500 font-medium uppercase tracking-wider">Customer</th>
                <th className="text-left px-4 py-3 text-xs text-slate-500 font-medium uppercase tracking-wider hidden md:table-cell">Phone</th>
                <th className="text-left px-4 py-3 text-xs text-slate-500 font-medium uppercase tracking-wider hidden lg:table-cell">Address</th>
                <th className="text-left px-4 py-3 text-xs text-slate-500 font-medium uppercase tracking-wider">Joined</th>
                <th className="text-right px-4 py-3 text-xs text-slate-500 font-medium uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="text-center py-12 text-slate-500">Loading...</td></tr>
              ) : customers.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-12">
                  <Users size={32} className="mx-auto text-slate-700 mb-2" />
                  <p className="text-slate-500 text-sm">No customers yet</p>
                </td></tr>
              ) : customers.map(c => (
                <tr key={c.id} className="table-row">
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-white">{c.name}</p>
                      <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
                        <Mail size={11} />
                        {c.email}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    {c.phone && (
                      <div className="flex items-center gap-1 text-xs text-slate-400">
                        <Phone size={11} />
                        {c.phone}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell">
                    {c.address && (
                      <div className="flex items-center gap-1 text-xs text-slate-400 max-w-[200px] truncate">
                        <MapPin size={11} className="shrink-0" />
                        {c.address}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {new Date(c.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => setEditCustomer(c)} className="p-1.5 text-slate-400 hover:text-sky-400 transition-colors">
                        <Edit size={15} />
                      </button>
                      <button onClick={() => handleDelete(c.id, c.name)} className="p-1.5 text-slate-400 hover:text-red-400 transition-colors">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && (
        <Modal title="Add New Customer" onClose={() => setShowAdd(false)}>
          <CustomerForm onSubmit={handleCreate} onCancel={() => setShowAdd(false)} loading={saving} />
        </Modal>
      )}

      {editCustomer && (
        <Modal title="Edit Customer" onClose={() => setEditCustomer(null)}>
          <CustomerForm
            initial={editCustomer}
            onSubmit={handleUpdate}
            onCancel={() => setEditCustomer(null)}
            loading={saving}
          />
        </Modal>
      )}
    </div>
  )
}

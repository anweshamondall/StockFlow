import { useEffect, useState, useCallback } from 'react'
import { Plus, Search, Eye, Trash2, ShoppingCart, X, ChevronDown, Minus } from 'lucide-react'
import { ordersApi, productsApi, customersApi } from '../api'
import toast from 'react-hot-toast'

const STATUS_STYLES = {
  pending: 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20',
  confirmed: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
  shipped: 'bg-purple-500/10 text-purple-400 border border-purple-500/20',
  delivered: 'bg-green-500/10 text-green-400 border border-green-500/20',
  cancelled: 'bg-red-500/10 text-red-400 border border-red-500/20',
}
const STATUS_ORDER = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled']

function Modal({ title, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className={`bg-slate-900 border border-slate-800 rounded-xl w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} max-h-[90vh] overflow-y-auto`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 sticky top-0 bg-slate-900">
          <h2 className="font-semibold text-white">{title}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={18} /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

function CreateOrderModal({ onClose, onCreated }) {
  const [customers, setCustomers] = useState([])
  const [products, setProducts] = useState([])
  const [customerId, setCustomerId] = useState('')
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState([{ product_id: '', quantity: 1 }])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    customersApi.list().then(r => setCustomers(r.data)).catch(() => {})
    productsApi.list().then(r => setProducts(r.data)).catch(() => {})
  }, [])

  const addItem = () => setItems(i => [...i, { product_id: '', quantity: 1 }])
  const removeItem = (idx) => setItems(i => i.filter((_, j) => j !== idx))
  const updateItem = (idx, key, val) => setItems(i => i.map((item, j) => j === idx ? { ...item, [key]: val } : item))

  const getProduct = (id) => products.find(p => p.id === parseInt(id))

  const total = items.reduce((sum, item) => {
    const p = getProduct(item.product_id)
    return sum + (p ? p.price * item.quantity : 0)
  }, 0)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!customerId) return toast.error('Please select a customer')
    const validItems = items.filter(i => i.product_id && i.quantity > 0)
    if (validItems.length === 0) return toast.error('Add at least one product')

    setSaving(true)
    try {
      await ordersApi.create({
        customer_id: parseInt(customerId),
        notes,
        items: validItems.map(i => ({ product_id: parseInt(i.product_id), quantity: parseInt(i.quantity) }))
      })
      toast.success('Order created!')
      onCreated()
      onClose()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create order')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="label">Customer *</label>
        <select className="input" value={customerId} onChange={e => setCustomerId(e.target.value)} required>
          <option value="">Select customer...</option>
          {customers.map(c => <option key={c.id} value={c.id}>{c.name} ({c.email})</option>)}
        </select>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="label mb-0">Order Items *</label>
          <button type="button" onClick={addItem} className="text-xs text-sky-400 hover:text-sky-300 flex items-center gap-1">
            <Plus size={12} /> Add item
          </button>
        </div>
        <div className="space-y-2">
          {items.map((item, idx) => {
            const p = getProduct(item.product_id)
            return (
              <div key={idx} className="flex gap-2 items-start">
                <div className="flex-1">
                  <select
                    className="input text-xs"
                    value={item.product_id}
                    onChange={e => updateItem(idx, 'product_id', e.target.value)}
                  >
                    <option value="">Select product...</option>
                    {products.map(prod => (
                      <option key={prod.id} value={prod.id} disabled={prod.stock_quantity === 0}>
                        {prod.name} — ₹{prod.price} (Stock: {prod.stock_quantity})
                      </option>
                    ))}
                  </select>
                  {p && <p className="text-xs text-slate-500 mt-0.5 ml-1">Subtotal: ₹{(p.price * item.quantity).toFixed(2)}</p>}
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => updateItem(idx, 'quantity', Math.max(1, item.quantity - 1))} className="p-1.5 text-slate-400 hover:text-white bg-slate-800 rounded">
                    <Minus size={12} />
                  </button>
                  <input
                    type="number"
                    min="1"
                    max={p?.stock_quantity || 999}
                    value={item.quantity}
                    onChange={e => updateItem(idx, 'quantity', parseInt(e.target.value) || 1)}
                    className="input w-16 text-center px-1 text-xs"
                  />
                  <button type="button" onClick={() => updateItem(idx, 'quantity', item.quantity + 1)} className="p-1.5 text-slate-400 hover:text-white bg-slate-800 rounded">
                    <Plus size={12} />
                  </button>
                </div>
                {items.length > 1 && (
                  <button type="button" onClick={() => removeItem(idx)} className="p-1.5 text-slate-600 hover:text-red-400 mt-0.5">
                    <X size={14} />
                  </button>
                )}
              </div>
            )
          })}
        </div>
        {total > 0 && (
          <div className="flex justify-end mt-3 pt-3 border-t border-slate-800">
            <span className="text-sm text-white font-medium">Total: ₹{total.toFixed(2)}</span>
          </div>
        )}
      </div>

      <div>
        <label className="label">Notes</label>
        <textarea className="input resize-none" rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Special instructions..." />
      </div>

      <div className="flex gap-3 pt-2">
        <button type="submit" className="btn-primary flex-1 justify-center" disabled={saving}>
          {saving ? 'Placing Order...' : 'Place Order'}
        </button>
        <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
      </div>
    </form>
  )
}

function OrderDetailModal({ order, onClose, onUpdate }) {
  const [updating, setUpdating] = useState(false)

  const handleStatusChange = async (status) => {
    setUpdating(true)
    try {
      await ordersApi.updateStatus(order.id, status)
      toast.success(`Order marked as ${status}`)
      onUpdate()
      onClose()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update status')
    } finally {
      setUpdating(false)
    }
  }

  return (
    <Modal title={`Order #${order.id}`} onClose={onClose} wide>
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-slate-500 text-xs mb-1">Customer</p>
            <p className="font-medium text-white">{order.customer?.name}</p>
            <p className="text-slate-400 text-xs">{order.customer?.email}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs mb-1">Status</p>
            <span className={`badge ${STATUS_STYLES[order.status]}`}>{order.status}</span>
          </div>
          <div>
            <p className="text-slate-500 text-xs mb-1">Order Date</p>
            <p className="text-slate-300">{new Date(order.created_at).toLocaleString()}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs mb-1">Total Amount</p>
            <p className="font-medium text-white">₹{order.total_amount.toFixed(2)}</p>
          </div>
        </div>

        {order.notes && (
          <div className="bg-slate-800 rounded-lg p-3 text-sm text-slate-300">
            <p className="text-xs text-slate-500 mb-1">Notes</p>
            {order.notes}
          </div>
        )}

        <div>
          <p className="text-xs text-slate-500 mb-3 uppercase tracking-wider font-medium">Items</p>
          <div className="space-y-2">
            {order.items?.map(item => (
              <div key={item.id} className="flex items-center justify-between py-2 border-b border-slate-800 last:border-0">
                <div>
                  <p className="text-sm font-medium text-white">{item.product?.name}</p>
                  <p className="text-xs font-mono text-slate-500">{item.product?.sku}</p>
                </div>
                <div className="text-right text-sm">
                  <p className="text-slate-300">{item.quantity} × ₹{item.unit_price.toFixed(2)}</p>
                  <p className="text-white font-medium">₹{(item.quantity * item.unit_price).toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {order.status !== 'cancelled' && order.status !== 'delivered' && (
          <div>
            <p className="text-xs text-slate-500 mb-2 uppercase tracking-wider font-medium">Update Status</p>
            <div className="flex flex-wrap gap-2">
              {STATUS_ORDER.filter(s => s !== order.status).map(s => (
                <button
                  key={s}
                  onClick={() => handleStatusChange(s)}
                  disabled={updating}
                  className={`badge capitalize cursor-pointer hover:opacity-80 transition-opacity ${STATUS_STYLES[s]} py-1.5 px-3`}
                >
                  → {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [viewOrder, setViewOrder] = useState(null)

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params = {}
      if (statusFilter) params.status = statusFilter
      const r = await ordersApi.list(params)
      setOrders(r.data)
    } catch {
      toast.error('Failed to load orders')
    } finally {
      setLoading(false)
    }
  }, [statusFilter])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  const handleDelete = async (id) => {
    if (!confirm('Delete this order? Stock will be restored.')) return
    try {
      await ordersApi.delete(id)
      toast.success('Order deleted, stock restored')
      fetchOrders()
    } catch {
      toast.error('Failed to delete order')
    }
  }

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Orders</h1>
          <p className="text-slate-500 text-sm mt-1">{orders.length} orders</p>
        </div>
        <button className="btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} /> New Order
        </button>
      </div>

      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setStatusFilter('')}
          className={`badge py-1.5 px-3 cursor-pointer transition-colors ${!statusFilter ? 'bg-slate-700 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
        >
          All
        </button>
        {Object.entries(STATUS_STYLES).map(([s, cls]) => (
          <button
            key={s}
            onClick={() => setStatusFilter(statusFilter === s ? '' : s)}
            className={`badge py-1.5 px-3 cursor-pointer capitalize transition-opacity ${statusFilter === s ? cls : 'bg-slate-800 text-slate-400 hover:text-white'}`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800">
                <th className="text-left px-4 py-3 text-xs text-slate-500 font-medium uppercase tracking-wider">Order</th>
                <th className="text-left px-4 py-3 text-xs text-slate-500 font-medium uppercase tracking-wider hidden sm:table-cell">Customer</th>
                <th className="text-left px-4 py-3 text-xs text-slate-500 font-medium uppercase tracking-wider">Status</th>
                <th className="text-right px-4 py-3 text-xs text-slate-500 font-medium uppercase tracking-wider">Amount</th>
                <th className="text-left px-4 py-3 text-xs text-slate-500 font-medium uppercase tracking-wider hidden md:table-cell">Date</th>
                <th className="text-right px-4 py-3 text-xs text-slate-500 font-medium uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center py-12 text-slate-500">Loading...</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-12">
                  <ShoppingCart size={32} className="mx-auto text-slate-700 mb-2" />
                  <p className="text-slate-500 text-sm">No orders found</p>
                </td></tr>
              ) : orders.map(o => (
                <tr key={o.id} className="table-row">
                  <td className="px-4 py-3">
                    <p className="font-medium text-white">#ORD-{String(o.id).padStart(4, '0')}</p>
                    <p className="text-xs text-slate-500">{o.items?.length || 0} item{o.items?.length !== 1 ? 's' : ''}</p>
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell">
                    <p className="text-slate-300">{o.customer?.name}</p>
                    <p className="text-xs text-slate-500">{o.customer?.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge capitalize ${STATUS_STYLES[o.status]}`}>{o.status}</span>
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-white">
                    ₹{o.total_amount.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell text-xs text-slate-500">
                    {new Date(o.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => setViewOrder(o)} className="p-1.5 text-slate-400 hover:text-sky-400 transition-colors">
                        <Eye size={15} />
                      </button>
                      <button onClick={() => handleDelete(o.id)} className="p-1.5 text-slate-400 hover:text-red-400 transition-colors">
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

      {showCreate && (
        <Modal title="New Order" onClose={() => setShowCreate(false)} wide>
          <CreateOrderModal onClose={() => setShowCreate(false)} onCreated={fetchOrders} />
        </Modal>
      )}

      {viewOrder && (
        <OrderDetailModal
          order={viewOrder}
          onClose={() => setViewOrder(null)}
          onUpdate={fetchOrders}
        />
      )}
    </div>
  )
}

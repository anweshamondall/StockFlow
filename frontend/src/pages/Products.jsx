import { useEffect, useState, useCallback } from 'react'
import { Plus, Search, Edit, Trash2, Package, AlertTriangle, X } from 'lucide-react'
import { productsApi } from '../api'
import toast from 'react-hot-toast'

const EMPTY_FORM = {
  name: '', sku: '', description: '', price: '', stock_quantity: '',
  category: '', low_stock_threshold: '10'
}

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <h2 className="font-semibold text-white">{title}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={18} /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

function ProductForm({ initial, onSubmit, onCancel, loading }) {
  const [form, setForm] = useState(initial || EMPTY_FORM)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({
      ...form,
      price: parseFloat(form.price),
      stock_quantity: parseInt(form.stock_quantity),
      low_stock_threshold: parseInt(form.low_stock_threshold)
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="label">Product Name *</label>
          <input className="input" value={form.name} onChange={e => set('name', e.target.value)} required placeholder="e.g. Wireless Headphones" />
        </div>
        <div>
          <label className="label">SKU *</label>
          <input className="input font-mono" value={form.sku} onChange={e => set('sku', e.target.value)} required placeholder="WH-001" />
        </div>
        <div>
          <label className="label">Category</label>
          <input className="input" value={form.category} onChange={e => set('category', e.target.value)} placeholder="Electronics" />
        </div>
        <div>
          <label className="label">Price (₹) *</label>
          <input className="input" type="number" step="0.01" min="0.01" value={form.price} onChange={e => set('price', e.target.value)} required placeholder="999.00" />
        </div>
        <div>
          <label className="label">Stock Quantity *</label>
          <input className="input" type="number" min="0" value={form.stock_quantity} onChange={e => set('stock_quantity', e.target.value)} required placeholder="100" />
        </div>
        <div>
          <label className="label">Low Stock Alert Threshold</label>
          <input className="input" type="number" min="0" value={form.low_stock_threshold} onChange={e => set('low_stock_threshold', e.target.value)} />
        </div>
        <div className="col-span-2">
          <label className="label">Description</label>
          <textarea className="input resize-none" rows={3} value={form.description} onChange={e => set('description', e.target.value)} placeholder="Product description..." />
        </div>
      </div>
      <div className="flex gap-3 pt-2">
        <button type="submit" className="btn-primary flex-1 justify-center" disabled={loading}>
          {loading ? 'Saving...' : initial ? 'Save Changes' : 'Add Product'}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
      </div>
    </form>
  )
}

function StockModal({ product, onClose, onUpdate }) {
  const [op, setOp] = useState('add')
  const [qty, setQty] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await productsApi.updateStock(product.id, { quantity: parseInt(qty), operation: op })
      toast.success('Stock updated')
      onUpdate()
      onClose()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update stock')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal title={`Update Stock — ${product.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <p className="text-sm text-slate-400 mb-3">Current stock: <span className="text-white font-medium">{product.stock_quantity}</span></p>
          <label className="label">Operation</label>
          <div className="grid grid-cols-3 gap-2">
            {['add', 'subtract', 'set'].map(o => (
              <button
                key={o}
                type="button"
                onClick={() => setOp(o)}
                className={`py-2 rounded-lg text-sm font-medium capitalize transition-colors ${op === o ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
              >
                {o}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">Quantity</label>
          <input className="input" type="number" min="0" value={qty} onChange={e => setQty(e.target.value)} required placeholder="Enter quantity" />
        </div>
        <div className="flex gap-3">
          <button type="submit" className="btn-primary flex-1 justify-center" disabled={loading}>
            {loading ? 'Updating...' : 'Update Stock'}
          </button>
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
        </div>
      </form>
    </Modal>
  )
}

export default function Products() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [categories, setCategories] = useState([])
  const [showAdd, setShowAdd] = useState(false)
  const [editProduct, setEditProduct] = useState(null)
  const [stockProduct, setStockProduct] = useState(null)
  const [saving, setSaving] = useState(false)

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const params = {}
      if (search) params.search = search
      if (filterCategory) params.category = filterCategory
      const r = await productsApi.list(params)
      setProducts(r.data)
    } catch {
      toast.error('Failed to load products')
    } finally {
      setLoading(false)
    }
  }, [search, filterCategory])

  useEffect(() => { fetchProducts() }, [fetchProducts])
  useEffect(() => {
    productsApi.categories().then(r => setCategories(r.data)).catch(() => {})
  }, [])

  const handleCreate = async (data) => {
    setSaving(true)
    try {
      await productsApi.create(data)
      toast.success('Product added!')
      setShowAdd(false)
      fetchProducts()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create product')
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (data) => {
    setSaving(true)
    try {
      await productsApi.update(editProduct.id, data)
      toast.success('Product updated!')
      setEditProduct(null)
      fetchProducts()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update product')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id, name) => {
    if (!confirm(`Delete "${name}"? This action cannot be undone.`)) return
    try {
      await productsApi.delete(id)
      toast.success('Product deleted')
      fetchProducts()
    } catch {
      toast.error('Failed to delete product')
    }
  }

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Products</h1>
          <p className="text-slate-500 text-sm mt-1">{products.length} products</p>
        </div>
        <button className="btn-primary" onClick={() => setShowAdd(true)}>
          <Plus size={16} /> Add Product
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            className="input pl-9"
            placeholder="Search by name or SKU..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input w-auto"
          value={filterCategory}
          onChange={e => setFilterCategory(e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800">
                <th className="text-left px-4 py-3 text-xs text-slate-500 font-medium uppercase tracking-wider">Product</th>
                <th className="text-left px-4 py-3 text-xs text-slate-500 font-medium uppercase tracking-wider hidden sm:table-cell">SKU</th>
                <th className="text-left px-4 py-3 text-xs text-slate-500 font-medium uppercase tracking-wider hidden md:table-cell">Category</th>
                <th className="text-right px-4 py-3 text-xs text-slate-500 font-medium uppercase tracking-wider">Price</th>
                <th className="text-right px-4 py-3 text-xs text-slate-500 font-medium uppercase tracking-wider">Stock</th>
                <th className="text-right px-4 py-3 text-xs text-slate-500 font-medium uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center py-12 text-slate-500">Loading...</td></tr>
              ) : products.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-12">
                  <Package size={32} className="mx-auto text-slate-700 mb-2" />
                  <p className="text-slate-500 text-sm">No products found</p>
                </td></tr>
              ) : products.map(p => (
                <tr key={p.id} className="table-row">
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-white">{p.name}</p>
                      {p.description && <p className="text-xs text-slate-500 truncate max-w-[200px]">{p.description}</p>}
                    </div>
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell">
                    <span className="font-mono text-xs text-slate-400 bg-slate-800 px-2 py-0.5 rounded">{p.sku}</span>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    {p.category && <span className="badge bg-slate-800 text-slate-300">{p.category}</span>}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-white">₹{p.price.toFixed(2)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => setStockProduct(p)}
                      className="inline-flex items-center gap-1 hover:opacity-80 transition-opacity"
                    >
                      {p.is_low_stock && <AlertTriangle size={13} className="text-yellow-400" />}
                      <span className={p.stock_quantity === 0 ? 'text-red-400 font-medium' : p.is_low_stock ? 'text-yellow-400 font-medium' : 'text-slate-300'}>
                        {p.stock_quantity}
                      </span>
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => setEditProduct(p)} className="p-1.5 text-slate-400 hover:text-sky-400 transition-colors">
                        <Edit size={15} />
                      </button>
                      <button onClick={() => handleDelete(p.id, p.name)} className="p-1.5 text-slate-400 hover:text-red-400 transition-colors">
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
        <Modal title="Add New Product" onClose={() => setShowAdd(false)}>
          <ProductForm onSubmit={handleCreate} onCancel={() => setShowAdd(false)} loading={saving} />
        </Modal>
      )}

      {editProduct && (
        <Modal title="Edit Product" onClose={() => setEditProduct(null)}>
          <ProductForm
            initial={{
              ...editProduct,
              price: editProduct.price.toString(),
              stock_quantity: editProduct.stock_quantity.toString(),
              low_stock_threshold: editProduct.low_stock_threshold.toString()
            }}
            onSubmit={handleUpdate}
            onCancel={() => setEditProduct(null)}
            loading={saving}
          />
        </Modal>
      )}

      {stockProduct && (
        <StockModal
          product={stockProduct}
          onClose={() => setStockProduct(null)}
          onUpdate={fetchProducts}
        />
      )}
    </div>
  )
}

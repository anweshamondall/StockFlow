import { useEffect, useState } from 'react'
import {
  Package, Users, ShoppingCart, DollarSign,
  AlertTriangle, TrendingUp, Clock, BarChart2
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Cell
} from 'recharts'
import { dashboardApi } from '../api'
import toast from 'react-hot-toast'

const STATUS_COLORS = {
  pending: 'bg-yellow-500/10 text-yellow-400',
  confirmed: 'bg-blue-500/10 text-blue-400',
  shipped: 'bg-purple-500/10 text-purple-400',
  delivered: 'bg-green-500/10 text-green-400',
  cancelled: 'bg-red-500/10 text-red-400',
}

function StatCard({ icon: Icon, label, value, sub, color = 'sky' }) {
  const colorMap = {
    sky: 'text-sky-400 bg-sky-500/10',
    green: 'text-green-400 bg-green-500/10',
    yellow: 'text-yellow-400 bg-yellow-500/10',
    purple: 'text-purple-400 bg-purple-500/10',
    red: 'text-red-400 bg-red-500/10',
  }
  return (
    <div className="card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">{label}</p>
          <p className="text-2xl font-bold text-white mt-1">{value}</p>
          {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
        </div>
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${colorMap[color]}`}>
          <Icon size={20} />
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dashboardApi.stats()
      .then(r => setStats(r.data))
      .catch(() => toast.error('Failed to load dashboard'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin w-8 h-8 border-2 border-sky-500 border-t-transparent rounded-full" />
    </div>
  )

  if (!stats) return null

  const statusChartData = Object.entries(stats.orders_by_status || {}).map(([k, v]) => ({
    name: k.charAt(0).toUpperCase() + k.slice(1),
    value: v
  }))

  const CHART_COLORS = ['#eab308', '#3b82f6', '#a855f7', '#22c55e', '#ef4444']

  return (
    <div className="space-y-6 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Overview of your inventory and orders</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={DollarSign} label="Total Revenue" value={`₹${stats.total_revenue.toLocaleString()}`} sub="Excluding cancelled" color="green" />
        <StatCard icon={ShoppingCart} label="Total Orders" value={stats.total_orders} sub={`${stats.pending_orders} pending`} color="sky" />
        <StatCard icon={Package} label="Products" value={stats.total_products} sub={`${stats.low_stock_products} low stock`} color="purple" />
        <StatCard icon={Users} label="Customers" value={stats.total_customers} color="yellow" />
      </div>

      {/* Alerts */}
      {(stats.out_of_stock > 0 || stats.low_stock_products > 0) && (
        <div className="flex flex-wrap gap-3">
          {stats.out_of_stock > 0 && (
            <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-2 rounded-lg text-sm">
              <AlertTriangle size={16} />
              {stats.out_of_stock} product{stats.out_of_stock > 1 ? 's' : ''} out of stock
            </div>
          )}
          {stats.low_stock_products > 0 && (
            <div className="flex items-center gap-2 bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 px-4 py-2 rounded-lg text-sm">
              <AlertTriangle size={16} />
              {stats.low_stock_products} product{stats.low_stock_products > 1 ? 's' : ''} running low
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Orders by Status */}
        <div className="card">
          <h2 className="font-semibold text-white mb-4 flex items-center gap-2">
            <BarChart2 size={16} className="text-sky-400" />
            Orders by Status
          </h2>
          {statusChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={statusChartData} barSize={32}>
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
                  labelStyle={{ color: '#f1f5f9', fontSize: 12 }}
                  itemStyle={{ color: '#94a3b8', fontSize: 12 }}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {statusChartData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-slate-500 text-sm text-center py-8">No orders yet</p>
          )}
        </div>

        {/* Top Products */}
        <div className="card">
          <h2 className="font-semibold text-white mb-4 flex items-center gap-2">
            <TrendingUp size={16} className="text-sky-400" />
            Top Selling Products
          </h2>
          {stats.top_products.length > 0 ? (
            <div className="space-y-3">
              {stats.top_products.map((p, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs text-slate-500 w-4">{i + 1}</span>
                    <span className="text-sm text-slate-300 truncate">{p.name}</span>
                  </div>
                  <span className="text-sm font-medium text-sky-400 ml-2">{p.total_sold} sold</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-500 text-sm text-center py-8">No sales data yet</p>
          )}
        </div>

        {/* Recent Orders */}
        <div className="card">
          <h2 className="font-semibold text-white mb-4 flex items-center gap-2">
            <Clock size={16} className="text-sky-400" />
            Recent Orders
          </h2>
          {stats.recent_orders.length > 0 ? (
            <div className="space-y-2">
              {stats.recent_orders.map(o => (
                <div key={o.id} className="flex items-center justify-between py-2 border-b border-slate-800 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-white">Order #{o.id}</p>
                    <p className="text-xs text-slate-500">{new Date(o.created_at).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`badge ${STATUS_COLORS[o.status]}`}>{o.status}</span>
                    <span className="text-sm font-medium text-white">₹{o.total_amount.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-500 text-sm text-center py-8">No orders yet</p>
          )}
        </div>

        {/* Low Stock */}
        <div className="card">
          <h2 className="font-semibold text-white mb-4 flex items-center gap-2">
            <AlertTriangle size={16} className="text-yellow-400" />
            Low Stock Alert
          </h2>
          {stats.low_stock_items.length > 0 ? (
            <div className="space-y-2">
              {stats.low_stock_items.map(p => (
                <div key={p.id} className="flex items-center justify-between py-2 border-b border-slate-800 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-white">{p.name}</p>
                    <p className="text-xs font-mono text-slate-500">{p.sku}</p>
                  </div>
                  <span className={`badge ${p.stock_quantity === 0 ? 'bg-red-500/10 text-red-400' : 'bg-yellow-500/10 text-yellow-400'}`}>
                    {p.stock_quantity} left
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-green-400 text-sm py-4">
              <span>✓</span> All products sufficiently stocked
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

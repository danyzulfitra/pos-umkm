'use client'

import { useAuth } from '../../lib/context/AuthContext'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { ShoppingCart, Package, AlertCircle } from 'lucide-react'

export default function DashboardPage() {
  const { user, umkm, loading, signOut } = useAuth()
  const router = useRouter()
  const [produk, setProduk] = useState([])
  const [cart, setCart] = useState<any[]>([])
  const [showCart, setShowCart] = useState(false)

  useEffect(() => {
    if (!loading && !user) router.push('/login')
    if (user) loadProduk()
  }, [user, loading])

  const loadProduk = async () => {
    const { data } = await supabase
      .from('produk')
      .select('*')
      .eq('umkm_id', user.id)
    setProduk(data || [] as any)
  }

  const addToCart = (item: any) => {
    const existing = cart.find(c => c.id === item.id)
    if (existing) {
      setCart(cart.map(c => c.id === item.id ? {...c, qty: c.qty + 1} : c))
    } else {
      setCart([...cart, {...item, qty: 1}])
    }
  }

  const total = cart.reduce((sum, item) => sum + (item.harga_jual * item.qty), 0)

  const checkout = async () => {
    if (cart.length === 0) return
    
    const { data: transaksi } = await supabase.from('transaksi').insert({
      umkm_id: user.id,
      total,
      nomor_nota: `TRX-${Date.now()}`
    }).select().single()

    for (const item of cart) {
      await supabase.from('transaksi_item').insert({
        transaksi_id: transaksi.id,
        produk_id: item.id,
        jumlah: item.qty,
        harga_satuan: item.harga_jual,
        subtotal: item.harga_jual * item.qty
      })
      
      await supabase.from('produk').update({
        stok: item.stok - item.qty
      }).eq('id', item.id)
    }

    alert('Transaksi berhasil!')
    setCart([])
    loadProduk()
  }

  if (loading) return <div className="p-8">Loading...</div>

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow p-4 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold">POS UMKM</h1>
          <p className="text-sm text-gray-600">{umkm?.nama}</p>
        </div>
        <div className="flex items-center gap-4">
          <span className={`px-3 py-1 rounded text-sm ${
            umkm?.tier === 'trial' ? 'bg-yellow-100 text-yellow-800' :
            umkm?.tier === 'free' ? 'bg-green-100 text-green-800' :
            'bg-blue-100 text-blue-800'
          }`}>
            {umkm?.tier?.toUpperCase()}
            {umkm?.tier === 'trial' && ` (sampai ${new Date(umkm?.trial_ends_at).toLocaleDateString('id-ID')})`}
          </span>
          <button onClick={signOut} className="text-red-600 hover:underline">
            Logout
          </button>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar Produk */}
        <div className="flex-1 p-4">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Package size={20} /> Daftar Produk
          </h2>
          
          {produk.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              Belum ada produk. <button className="text-blue-600">Tambah produk</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {produk.map((item: any) => (
                <div key={item.id} className="bg-white p-4 rounded shadow hover:shadow-md transition">
                  <h3 className="font-medium">{item.nama}</h3>
                  <p className="text-sm text-gray-600">SKU: {item.sku || '-'}</p>
                  <p className="text-lg font-bold text-blue-600 mt-2">
                    Rp {item.harga_jual?.toLocaleString('id-ID')}
                  </p>
                  <p className="text-sm text-gray-500">Stok: {item.stok}</p>
                  
                  {item.expiry_date && new Date(item.expiry_date) < new Date(Date.now() + 30*24*60*60*1000) && (
                    <p className="text-xs text-red-600 flex items-center gap-1 mt-1">
                      <AlertCircle size={12} /> Kadaluarsa: {new Date(item.expiry_date).toLocaleDateString('id-ID')}
                    </p>
                  )}
                  
                  <button
                    onClick={() => addToCart(item)}
                    disabled={item.stok <= 0}
                    className="w-full mt-3 bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:bg-gray-300"
                  >
                    {item.stok > 0 ? 'Tambah' : 'Habis'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cart Sidebar */}
        <div className="w-80 bg-white shadow-lg p-4">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <ShoppingCart size={20} /> Keranjang
          </h2>
          
          {cart.length === 0 ? (
            <p className="text-gray-500 text-center py-8">Keranjang kosong</p>
          ) : (
            <>
              <div className="space-y-3 mb-4 max-h-96 overflow-auto">
                {cart.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <div>
                      <p className="font-medium">{item.nama}</p>
                      <p className="text-gray-600">{item.qty} × Rp {item.harga_jual?.toLocaleString('id-ID')}</p>
                    </div>
                    <p className="font-medium">
                      Rp {(item.qty * item.harga_jual)?.toLocaleString('id-ID')}
                    </p>
                  </div>
                ))}
              </div>
              
              <div className="border-t pt-4">
                <div className="flex justify-between text-xl font-bold mb-4">
                  <span>Total</span>
                  <span>Rp {total?.toLocaleString('id-ID')}</span>
                </div>
                <button
                  onClick={checkout}
                  className="w-full bg-green-600 text-white py-3 rounded hover:bg-green-700 font-medium"
                >
                  Bayar
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
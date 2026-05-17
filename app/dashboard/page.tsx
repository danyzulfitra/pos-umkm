'use client'

import { useAuth } from '../../lib/context/AuthContext'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { ShoppingCart, Package, AlertCircle, Plus } from 'lucide-react'
import Link from 'next/link' // Tambahan: Import Link untuk navigasi

export default function DashboardPage() {
  const { user, umkm, loading, signOut } = useAuth()
  const router = useRouter()
  const [produk, setProduk] = useState<any[]>([])
  const [cart, setCart] = useState<any[]>([])
  const [isProcessing, setIsProcessing] = useState(false)

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
    if (user) {
      loadProduk()
    }
  }, [user, loading, router])

  const loadProduk = async () => {
    if (!user) return
    const { data, error } = await supabase
      .from('produk')
      .select('*')
      .eq('umkm_id', user.id)
      .order('nama', { ascending: true })
    
    if (error) {
      console.error('Error loading produk:', error)
    } else {
      setProduk(data || [])
    }
  }

  const addToCart = (item: any) => {
    const existing = cart.find(c => c.id === item.id)
    if (existing) {
      if (existing.qty < item.stok) {
        setCart(cart.map(c => c.id === item.id ? { ...c, qty: c.qty + 1 } : c))
      } else {
        alert('Stok tidak mencukupi')
      }
    } else {
      setCart([...cart, { ...item, qty: 1 }])
    }
  }

  const total = cart.reduce((sum, item) => sum + (item.harga_jual * item.qty), 0)

  const checkout = async () => {
    if (cart.length === 0 || isProcessing) return
    setIsProcessing(true)

    try {
      // 1. Simpan Transaksi Utama
      const { data: transaksi, error: trxError } = await supabase
        .from('transaksi')
        .insert({
          umkm_id: user?.id,
          total: total,
          nomor_nota: `TRX-${Date.now()}`
        })
        .select()
        .single()

      if (trxError) throw trxError

      // 2. Simpan Item Transaksi & Update Stok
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
    } catch (error: any) {
      alert('Gagal melakukan checkout: ' + error.message)
    } finally {
      setIsProcessing(false)
    }
  }

  if (loading) return (
    <div className="flex h-screen items-center justify-center">
      <p className="text-lg">Memuat Data...</p>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow p-4 flex justify-between items-center sticky top-0 z-10">
        <div>
          <h1 className="text-xl font-bold text-blue-600">POS UMKM</h1>
          <p className="text-sm text-gray-600">{umkm?.nama || 'Nama Toko'}</p>
        </div>
        <div className="flex items-center gap-4">
          <span className={`px-3 py-1 rounded-full text-xs font-bold ${
            umkm?.tier === 'trial' ? 'bg-yellow-100 text-yellow-800' :
            umkm?.tier === 'free' ? 'bg-green-100 text-green-800' :
            'bg-blue-100 text-blue-800'
          }`}>
            {umkm?.tier?.toUpperCase() || 'FREE'}
            {umkm?.tier === 'trial' && umkm?.trial_ends_at && (
              ` (sampai ${new Date(umkm.trial_ends_at).toLocaleDateString('id-ID')})`
            )}
          </span>
          <button onClick={signOut} className="text-sm text-red-600 hover:font-bold transition-all">
            Logout
          </button>
        </div>
      </header>

      <div className="flex flex-col md:flex-row">
        {/* Konten Produk */}
        <div className="flex-1 p-4 md:p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Package size={24} className="text-gray-700" /> Daftar Produk
            </h2>
            {/* Tombol Tambah Produk di pojok kanan atas daftar */}
            <Link 
              href="/dashboard/tambah" 
              className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition"
            >
              <Plus size={18} /> Tambah Produk
            </Link>
          </div>
          
          {produk.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-xl border-2 border-dashed border-gray-200">
              <p className="text-gray-500 mb-4">Belum ada produk di etalase Anda.</p>
              <Link href="/dashboard/tambah" className="text-blue-600 font-bold hover:underline">
                Mulai Tambah Produk Pertama
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {produk.map((item: any) => (
                <div key={item.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition">
                  <h3 className="font-bold text-gray-800 truncate">{item.nama}</h3>
                  <p className="text-xs text-gray-500 mb-2">SKU: {item.sku || '-'}</p>
                  <p className="text-lg font-black text-blue-600">
                    Rp {item.harga_jual?.toLocaleString('id-ID')}
                  </p>
                  <p className={`text-xs mt-1 ${item.stok <= 5 ? 'text-red-500 font-bold' : 'text-gray-500'}`}>
                    Stok: {item.stok}
                  </p>
                  
                  {item.expiry_date && new Date(item.expiry_date) < new Date(Date.now() + 30*24*60*60*1000) && (
                    <div className="text-[10px] text-red-600 flex items-center gap-1 mt-2 bg-red-50 p-1 rounded">
                      <AlertCircle size={10} /> Kadaluarsa: {new Date(item.expiry_date).toLocaleDateString('id-ID')}
                    </div>
                  )}
                  
                  <button
                    onClick={() => addToCart(item)}
                    disabled={item.stok <= 0}
                    className="w-full mt-4 bg-blue-600 text-white py-2 rounded-lg font-bold hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-500 transition"
                  >
                    {item.stok > 0 ? 'Tambah' : 'Stok Habis'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar Keranjang */}
        <div className="w-full md:w-96 bg-white border-l h-[calc(100vh-73px)] sticky top-[73px] p-6 flex flex-col">
          <h2 className="text-xl font-bold mb-6 flex items-center gap-2 border-b pb-4">
            <ShoppingCart size={24} className="text-gray-700" /> Keranjang
          </h2>
          
          <div className="flex-1 overflow-y-auto">
            {cart.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-gray-400">Keranjang masih kosong</p>
              </div>
            ) : (
              <div className="space-y-4">
                {cart.map((item) => (
                  <div key={item.id} className="flex justify-between items-start">
                    <div className="flex-1 pr-4">
                      <p className="font-bold text-sm text-gray-800">{item.nama}</p>
                      <p className="text-xs text-gray-500">
                        {item.qty} x Rp {item.harga_jual?.toLocaleString('id-ID')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-sm text-blue-600">
                        Rp {(item.qty * item.harga_jual)?.toLocaleString('id-ID')}
                      </p>
                      <button 
                        onClick={() => setCart(cart.filter(c => c.id !== item.id))}
                        className="text-[10px] text-red-500 hover:underline"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          {cart.length > 0 && (
            <div className="border-t pt-6 mt-4">
              <div className="flex justify-between text-lg font-black mb-6 text-gray-900">
                <span>Total</span>
                <span>Rp {total?.toLocaleString('id-ID')}</span>
              </div>
              <button
                onClick={checkout}
                disabled={isProcessing}
                className="w-full bg-green-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-green-700 disabled:bg-gray-400 shadow-lg shadow-green-100 transition"
              >
                {isProcessing ? 'Memproses...' : 'Selesaikan Pembayaran'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
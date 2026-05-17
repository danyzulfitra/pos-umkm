'use client'

import { useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { useAuth } from '../../../lib/context/AuthContext'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Save } from 'lucide-react'

export default function TambahProdukPage() {
  const { user } = useAuth()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  
  const [formData, setFormData] = useState({
    nama: '',
    sku: '',
    harga_jual: '',
    stok: '',
    expiry_date: ''
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const { error } = await supabase.from('produk').insert({
        umkm_id: user?.id,
        nama: formData.nama,
        sku: formData.sku,
        harga_jual: parseInt(formData.harga_jual),
        stok: parseInt(formData.stok),
        expiry_date: formData.expiry_date || null
      })

      if (error) throw error

      alert('Produk berhasil ditambahkan!')
      router.push('/dashboard') // Kembali ke dashboard setelah sukses
      router.refresh()
    } catch (error: any) {
      alert('Error: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-2xl mx-auto">
        <Link href="/dashboard" className="flex items-center gap-2 text-gray-600 mb-6 hover:text-black">
          <ArrowLeft size={20} /> Kembali ke Dashboard
        </Link>

        <div className="bg-white p-8 rounded-2xl shadow-sm border">
          <h1 className="text-2xl font-bold mb-6">Tambah Produk Baru</h1>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nama Produk</label>
              <input
                required
                type="text"
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="Contoh: Kopi Susu Gula Aren"
                onChange={(e) => setFormData({...formData, nama: e.target.value})}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Harga Jual (Rp)</label>
                <input
                  required
                  type="number"
                  className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="15000"
                  onChange={(e) => setFormData({...formData, harga_jual: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Stok Awal</label>
                <input
                  required
                  type="number"
                  className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="100"
                  onChange={(e) => setFormData({...formData, stok: e.target.value})}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">SKU / Kode Produk (Opsional)</label>
              <input
                type="text"
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="BRG-001"
                onChange={(e) => setFormData({...formData, sku: e.target.value})}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tanggal Kadaluarsa (Opsional)</label>
              <input
                type="date"
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                onChange={(e) => setFormData({...formData, expiry_date: e.target.value})}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-blue-700 disabled:bg-gray-400 mt-6 flex items-center justify-center gap-2 transition"
            >
              {loading ? 'Menyimpan...' : <><Save size={20} /> Simpan Produk</>}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
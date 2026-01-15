'use client';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { areaApi, CustomerGroup } from './areas';
import { UtilityHeader } from '@/components/UtilityHeader';

export default function AreasPage() {
    const router = useRouter();
    const [areas, setAreas] = useState<CustomerGroup[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newAreaName, setNewAreaName] = useState('');
    const [newAreaDesc, setNewAreaDesc] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        fetchAreas();
    }, []);

    const fetchAreas = async () => {
        try {
            setIsLoading(true);
            const response = await areaApi.getAll();
            setAreas(response.data || []);
        } catch (error) {
            toast.error('Failed to load areas');
        } finally {
            setIsLoading(false);
        }
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newAreaName.trim()) return;

        try {
            setIsSubmitting(true);
            await areaApi.create({ name: newAreaName, description: newAreaDesc });
            toast.success('Area created successfully');
            setShowCreateModal(false);
            setNewAreaName('');
            setNewAreaDesc('');
            fetchAreas();
        } catch (error) {
            toast.error('Failed to create area');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Are you sure? This will unassign all members.')) return;
        try {
            await areaApi.delete(id);
            toast.success('Area deleted');
            fetchAreas();
        } catch (error) {
            toast.error('Failed to delete');
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
        }}>
            {/* Header */}
            <UtilityHeader
                title="Area Managment"
                backTitle="← Dashboard"
                backURL="/dashboard"
                actionButton={<button
                    onClick={() => setShowCreateModal(true)}
                    style={{
                        background: '#ffffffff',
                        color: 'black',
                        border: 'none',
                        padding: '12px 24px',
                        borderRadius: '12px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'
                    }}
                >
                    + Create Area
                </button>}
            />

            {/* Grid */}
            <div style={{
                maxWidth: '1200px',
                margin: '0 auto',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                gap: '24px'
            }}>
                {areas.map(area => (
                    <div key={area.id} style={{
                        background: 'white',
                        borderRadius: '16px',
                        padding: '24px',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '16px'
                    }}>
                        <div>
                            <h3 style={{ fontSize: '1.25rem', fontWeight: '700', margin: '0 0 8px 0' }}>{area.name}</h3>
                            <p style={{ color: '#64748b', margin: 0, fontSize: '0.9rem' }}>{area.description || 'No description'}</p>
                        </div>

                        <div style={{
                            display: 'flex',
                            gap: '12px',
                            fontSize: '0.9rem',
                            color: '#64748b',
                            background: '#f1f5f9',
                            padding: '12px',
                            borderRadius: '8px'
                        }}>
                            <div>👥 {area?._count?.members || 0} Members</div>
                            <div>👷 {area?._count?.assignments || 0} Assignments</div>
                        </div>

                        <div style={{ marginTop: 'auto', display: 'flex', gap: '8px' }}>
                            <button
                                onClick={() => router.push(`/areas/${area.id}`)}
                                style={{
                                    flex: 1,
                                    padding: '8px',
                                    borderRadius: '8px',
                                    border: '1px solid #cbd5e1',
                                    background: 'white',
                                    cursor: 'pointer',
                                    fontWeight: '500'
                                }}
                            >
                                Manage
                            </button>
                            <button
                                onClick={() => handleDelete(area.id)}
                                style={{
                                    padding: '8px 12px',
                                    borderRadius: '8px',
                                    border: '1px solid #fca5a5',
                                    background: '#fef2f2',
                                    color: '#dc2626',
                                    cursor: 'pointer'
                                }}
                            >
                                🗑️
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {areas.length === 0 && !isLoading && (
                <div style={{ textAlign: 'center', padding: '60px', color: '#64748b' }}>
                    <h2>No Areas Found</h2>
                    <p>Create a new area to get started</p>
                </div>
            )}

            {/* Modal */}
            {showCreateModal && (
                <div style={{
                    position: 'fixed',
                    top: "0",
                    left: "0",
                    width: '100%',
                    height: '100%',
                    background: 'rgba(0,0,0,0.5)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: 100
                }}>
                    <div style={{
                        background: 'white',
                        padding: '32px',
                        borderRadius: '24px',
                        width: '400px',
                        maxWidth: '90%'
                    }}>
                        <h2 style={{ marginTop: 0 }}>Create New Area</h2>
                        <form onSubmit={handleCreate}>
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Area Name</label>
                                <input
                                    type="text"
                                    required
                                    value={newAreaName}
                                    onChange={e => setNewAreaName(e.target.value)}
                                    style={{
                                        width: '100%',
                                        padding: '12px',
                                        borderRadius: '8px',
                                        border: '1px solid #cbd5e1'
                                    }}
                                    placeholder="e.g. Sector 71"
                                />
                            </div>
                            <div style={{ marginBottom: '24px' }}>
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Description</label>
                                <textarea
                                    value={newAreaDesc}
                                    onChange={e => setNewAreaDesc(e.target.value)}
                                    style={{
                                        width: '100%',
                                        padding: '12px',
                                        borderRadius: '8px',
                                        border: '1px solid #cbd5e1',
                                        minHeight: '80px'
                                    }}
                                    placeholder="Optional details..."
                                />
                            </div>
                            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                                <button
                                    type="button"
                                    onClick={() => setShowCreateModal(false)}
                                    style={{
                                        padding: '12px 20px',
                                        border: 'none',
                                        background: '#f1f5f9',
                                        borderRadius: '8px',
                                        cursor: 'pointer',
                                        fontWeight: 500
                                    }}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    style={{
                                        padding: '12px 20px',
                                        border: 'none',
                                        background: '#3b82f6',
                                        color: 'white',
                                        borderRadius: '8px',
                                        cursor: 'pointer',
                                        fontWeight: 500,
                                        opacity: isSubmitting ? 0.7 : 1
                                    }}
                                >
                                    {isSubmitting ? 'Creating...' : 'Create Area'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

import { areaApi, CustomerGroup } from '@/app/areas/areas';
import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';

interface AssignAreaModalProps {
    worker: any;
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export default function AssignAreaModal({ worker, isOpen, onClose, onSuccess }: AssignAreaModalProps) {
    const [areas, setAreas] = useState<CustomerGroup[]>([]);
    const [selectedAreaId, setSelectedAreaId] = useState<number | ''>('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (isOpen) {
            loadAreas();
        }
    }, [isOpen]);

    const loadAreas = async () => {
        setIsLoading(true);
        try {
            const response = await areaApi.getAll();
            setAreas(response.data || []);
        } catch (e) {
            toast.error('Failed to load areas');
        } finally {
            setIsLoading(false);
        }
    };

    const handleUnassign = async (id: number, assignmentId: number) => {
        if (!confirm('Remove this area assignment?')) return;
        try {
            await areaApi.unassignWorker(id, assignmentId);
            toast.success('Unassigned area');
            onSuccess(); // Refresh
            onClose();
        } catch (error) {
            toast.error('Failed to unassign');
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedAreaId || !worker) return;

        setIsSubmitting(true);
        try {
            await areaApi.assignWorker(Number(selectedAreaId), worker.workerId);
            toast.success(`Assigned ${worker.firstName} to area`);
            onSuccess();
            onClose();
        } catch (error) {
            toast.error('Assignment failed');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1000
        }}>
            <div style={{
                background: 'white',
                borderRadius: '16px',
                padding: '32px',
                width: '450px',
                maxWidth: '90%'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h2 style={{ margin: 0 }}>Assign Area</h2>
                    <button onClick={onClose} style={{ border: 'none', background: 'transparent', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
                </div>

                <p style={{ color: '#64748b', marginBottom: '24px' }}>Managing areas for <strong>{worker?.firstName} {worker?.lastName}</strong></p>

                {/* Current Assignments */}
                <div style={{ marginBottom: '24px', background: '#f8fafc', padding: '16px', borderRadius: '12px' }}>
                    <h4 style={{ margin: '0 0 12px 0', fontSize: '0.9rem', color: '#64748b' }}>Current Assignments</h4>
                    {worker?.groupAssignments?.length > 0 ? (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                            {worker.groupAssignments.map((ga: any) => (
                                <div key={ga.id} style={{
                                    background: 'white',
                                    border: '1px solid #e2e8f0',
                                    borderRadius: '8px',
                                    padding: '6px 12px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    fontSize: '0.9rem'
                                }}>
                                    <span>{ga.group.name}</span>
                                    <button
                                        onClick={() => handleUnassign(worker?.workerId, ga?.group?.id)}
                                        style={{
                                            border: 'none',
                                            background: '#fee2e2',
                                            color: '#ef4444',
                                            borderRadius: '50%',
                                            width: '20px',
                                            height: '20px',
                                            cursor: 'pointer',
                                            lineHeight: '1',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                                        }}
                                    >
                                        ×
                                    </button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div style={{ fontSize: '0.9rem', color: '#94a3b8', fontStyle: 'italic' }}>No active areas</div>
                    )}
                </div>

                <form onSubmit={handleSubmit}>
                    <div style={{ marginBottom: '24px' }}>
                        <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Assign New Area</label>
                        {isLoading ? (
                            <div>Loading areas...</div>
                        ) : (
                            <select
                                value={selectedAreaId}
                                onChange={e => setSelectedAreaId(Number(e.target.value))}
                                style={{
                                    width: '100%',
                                    padding: '12px',
                                    borderRadius: '8px',
                                    border: '1px solid #cbd5e1',
                                    fontSize: '1rem'
                                }}
                            >
                                <option value="">-- Select an Area --</option>
                                {areas.map(area => (
                                    <option key={area.id} value={area.id} disabled={worker?.groupAssignments?.some((ga: any) => ga?.group?.id === area?.id)}>
                                        {area.name} ({area?._count?.members || 0} members) ( {area?._count?.assignments || 0} assignments)
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>

                    <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                        <button
                            type="button"
                            onClick={onClose}
                            style={{
                                padding: '12px 20px',
                                border: 'none',
                                background: '#f1f5f9',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontWeight: 500
                            }}
                        >
                            Done
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting || !selectedAreaId}
                            style={{
                                padding: '12px 20px',
                                border: 'none',
                                background: '#3b82f6',
                                color: 'white',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontWeight: 500,
                                opacity: (isSubmitting || !selectedAreaId) ? 0.7 : 1
                            }}
                        >
                            {isSubmitting ? 'Assigning...' : 'Assign Area'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

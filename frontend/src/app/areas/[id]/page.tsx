'use client';
import React, { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { areaApi, CustomerGroup, GroupAssignment } from '../areas';
import { diffMembers } from '../utils';
import { UtilityHeader } from '@/components/UtilityHeader';
import { Customer } from '@/app/customer/customer';

const CustomerItem = ({ customer, onClick, actionLabel, color }: any) => (
    <div
        onClick={() => onClick(customer)}
        style={{
            padding: '12px',
            background: 'white',
            border: '1px solid #e2e8f0',
            marginBottom: '8px',
            borderRadius: '8px',
            cursor: 'pointer',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            transition: 'all 0.2s',
        }}
        onMouseEnter={(e) => e.currentTarget.style.borderColor = color}
        onMouseLeave={(e) => e.currentTarget.style.borderColor = '#e2e8f0'}
    >
        <div>
            <div style={{ fontWeight: '600', color: '#334155' }}>{customer.firstName} {customer.lastName}</div>
            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{customer.phoneNumber || 'No Phone'}</div>
        </div>
        <div style={{ color, fontSize: '1.2rem' }}>{actionLabel}</div>
    </div>
);

export default function AreaDetailsPage({ params }: { params: Promise<{ id: string }> }) {
    const router = useRouter();
    const { id } = use(params);

    const [area, setArea] = useState<CustomerGroup | null>(null);
    const [availableCustomers, setAvailableCustomers] = useState<Customer[]>([]);
    const [currentMembers, setCurrentMembers] = useState<GroupAssignment[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        loadData();
    }, [id]);

    const loadData = async () => {
        try {
            const [areaData, customersData] = await Promise.all([
                areaApi.getOne(Number(id)),
                areaApi.getAllCustomers()
            ]);

            setArea(areaData.data);

            setCurrentMembers(areaData?.data?.members || []);

            // Calculate available
            const available = diffMembers(areaData?.data?.members || [], customersData?.data || []);
            setAvailableCustomers(available);

        } catch (error) {
            console.log({ error })
            toast.error('Failed to load data');
            router.push('/areas');
        } finally {
            setIsLoading(false);
        }
    };

    const handleAddMember = async (customer: any) => {
        try {
            // Optimistic Update
            const newMembers = [...currentMembers, customer];
            const newAvailable = availableCustomers.filter(c => c.customerId !== customer.customerId);

            setCurrentMembers(newMembers);
            setAvailableCustomers(newAvailable);
            const res = await areaApi.addMembers(Number(id), [customer.customerId]);
            if (res.success) {
                loadData();
                toast.success('Added member');
            } else {
                toast.error('Failed to add');
                loadData(); // Revert
            }
        } catch (error) {
            toast.error('Failed to add');
            loadData(); // Revert
        }
    };

    const handleRemoveMember = async (customer: any) => {
        try {
            // Optimistic
            const newMembers = currentMembers.filter(c => c.customerId !== customer.customerId);
            const newAvailable = [...availableCustomers, customer]; // Sort optional

            setCurrentMembers(newMembers);
            setAvailableCustomers(newAvailable);

            await areaApi.removeMembers(Number(id), [customer.customerId]);
            toast.success('Removed member');
        } catch (error) {
            toast.error('Failed to remove');
            loadData();
        }
    };

    // Filtering
    const filteredAvailable = availableCustomers.filter(c =>
    (c.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.phoneNumber?.includes(searchTerm))
    );

    if (isLoading) return <div style={{ padding: '40px', textAlign: 'center' }}>Loading...</div>;

    if (!area) return <div style={{ padding: '40px', textAlign: 'center' }}>Area not found</div>;

    return (
        <div style={{
            minHeight: '100vh',
            background: '#f8fafc',
        }}>
            {/* Header */}
            <UtilityHeader
                title={area.name}
                backTitle="← Back to Areas"
                backURL="/areas"
            />
            <div style={{ padding: '40px' }}>
                <div style={{ marginBottom: '32px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end' }}>
                        <div>
                            <h1 style={{ margin: 0, fontSize: '2rem', color: '#1e293b' }}>{area.name}</h1>
                            <p style={{ margin: '8px 0 0 0', color: '#64748b' }}>{area.description}</p>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '0.9rem', color: '#64748b' }}>Total Members</div>
                            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#3b82f6' }}>{currentMembers.length}</div>
                        </div>
                    </div>
                </div>

                {/* Member Management Interface */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px', height: '600px' }}>
                    {/* Left: Available */}
                    <div style={{ background: 'white', borderRadius: '16px', padding: '24px', display: 'flex', flexDirection: 'column', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
                        <h3 style={{ marginTop: 0 }}>Available Customers</h3>
                        <input
                            type="text"
                            placeholder="Search by name or phone..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            style={{ padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '16px', width: '100%' }}
                        />
                        <div style={{ flex: 1, overflowY: 'auto' }}>
                            {filteredAvailable.map(c => (
                                <CustomerItem
                                    key={c.customerId}
                                    customer={c}
                                    onClick={handleAddMember}
                                    actionLabel="+"
                                    color="#3b82f6"
                                />
                            ))}
                            {filteredAvailable.length === 0 && <div style={{ textAlign: 'center', color: '#94a3b8', marginTop: '20px' }}>No matching customers</div>}
                        </div>
                    </div>

                    {/* Right: Assigned */}
                    <div style={{ background: 'white', borderRadius: '16px', padding: '24px', display: 'flex', flexDirection: 'column', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
                        <h3 style={{ marginTop: 0 }}>Assigned Members</h3>
                        <div style={{ marginBottom: '16px', height: '42px' }}></div> {/* Spacer to align */}
                        <div style={{ flex: 1, overflowY: 'auto' }}>
                            {currentMembers.map(c => (
                                c?.customer && (
                                    <CustomerItem
                                        key={c.customerId}
                                        customer={c.customer}
                                        onClick={handleRemoveMember}
                                        actionLabel="×"
                                        color="#ef4444"
                                    />
                                )
                            ))}
                            {currentMembers.length === 0 && <div style={{ textAlign: 'center', color: '#94a3b8', marginTop: '20px' }}>No members in this area</div>}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

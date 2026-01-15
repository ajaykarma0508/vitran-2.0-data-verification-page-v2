'use client'

import React, { useState, useEffect, useRef } from 'react'
import toast from 'react-hot-toast'
import { UtilityHeader } from '@/components/UtilityHeader';
import { workerService } from '@/lib/api/worker';
import { customerService } from '@/lib/api/customer';
import { customerGroupService } from '@/lib/api/customer-group';
import { APIResponse, dailyVerificationService, DeliveryCard, ProductSummary, ReturnProduct } from '@/lib/api/daily-verification';
import { DeliveryCardComponent } from '@/components/DeliveryCard';
import { ReturnCardComponent } from '@/components/ReturnCard';
import { CustomerClassification } from '../customer/customer';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

interface FilterOption {
  id: number;
  name: string;
}

export default function DataVerificationPage() {
  // values for filters
  const [workers, setWorkers] = useState<FilterOption[]>([])
  const [customers, setCustomers] = useState<FilterOption[]>([])
  const [areas, setAreas] = useState<FilterOption[]>([])

  // Filter states
  const [selectedWorker, setSelectedWorker] = useState<number>(0)
  const [selectedCustomer, setSelectedCustomer] = useState<number>(0)
  const [selectedArea, setSelectedArea] = useState<number>(0)
  const [selectedDate, setSelectedDate] = useState(new Date())

  const [isEditing, setIsEditing] = useState<{ [key: number]: boolean }>({})

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const cardsContainerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [expectedPayment, setExpectedPayment] = useState(0)
  const [collectedPayment, setCollectedPayment] = useState(0)

  const [deliveryCards, setDeliveryCards] = useState<DeliveryCard[]>([])
  const [products, setProducts] = useState<ProductSummary[]>([])
  const [returnProducts, setReturnProducts] = useState<ReturnProduct[]>([])
  const [cashCollected, setCashCollected] = useState(0)
  const [currentCardIndex, setCurrentCardIndex] = useState(0)

  useEffect(() => {
    const fetchDataForFilters = async () => {
      const workerRes = await workerService.list();
      if (workerRes && Array.isArray(workerRes)) {
        setWorkers(workerRes.map((worker) => ({
          id: worker.workerId,
          name: worker.firstName + ' ' + (worker.lastName || '')
        })) || [])
      }

      const customerRes = await customerService.list();
      if (customerRes.success) {
        setCustomers(customerRes?.data?.map((customer) => ({
          id: customer.customerId,
          name: customer.firstName + ' ' + (customer.lastName || '')
        })) || [])
      }

      const areaRes = await customerGroupService.list();
      if (areaRes.success) {
        setAreas(areaRes?.data?.map((area) => ({
          id: area.id,
          name: area.name
        })) || [])
      }
    }
    fetchDataForFilters();
  }, [])

  useEffect(() => {
    if (cardRefs.current[currentCardIndex] && cardsContainerRef.current) {
      const card = cardRefs.current[currentCardIndex];
      const container = cardsContainerRef.current;
      const cardLeft = card.offsetLeft;
      const cardWidth = card.offsetWidth;
      const containerWidth = container.offsetWidth;

      const scrollLeft = cardLeft - (containerWidth / 2) + (cardWidth / 2);
      container.scrollTo({ left: scrollLeft, behavior: 'smooth' });
    }
  }, [currentCardIndex]);

  const confirmCard = async (cardId: number) => {
    const card = deliveryCards.find(c => c.id === cardId);
    if (!card) return;

    try {
      setSubmitting(true);

      const deliveryData = card.products.map(product => ({
        customerId: card.id,
        workerId: selectedWorker,
        inventoryId: product.inventoryId,
        productId: product.productId,
        productName: product.productName,
        deliveredQuantity: product.quantity,
        price: product.price,
        bill: product.quantity * product.price,
        customerName: card.customerName,
        area: card.area,
        phone: card.phone,
        isCollected: card.isCollected,
        date: selectedDate.toISOString()
      }));

      const response = await fetch(`${API_BASE_URL}/verification/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deliveries: deliveryData,
          cashData: [
            {
              workerId: selectedWorker,
              actualAmount: card.bill
            }
          ],
          verifiedBy: 'admin'
        })
      });

      const result = await response.json();

      if (result.success) {
        toast.success('Delivery verified successfully');

        setDeliveryCards(cards => {
          const updatedCards = cards.map(c =>
            c.id === cardId ? { ...c, status: 'Confirmed' } : c
          );

          const currentIndex = updatedCards.findIndex(c => c.id === cardId);
          const nextPendingIndex = updatedCards.findIndex(
            (c, idx) => idx > currentIndex && c.status === 'Pending'
          );

          if (nextPendingIndex !== -1) {
            setCurrentCardIndex(nextPendingIndex);
          } else if (currentIndex < updatedCards.length - 1) {
            setCurrentCardIndex(currentIndex + 1);
          }

          return updatedCards;
        });

        // Update products approved quantities
        // setProducts(prevProducts => {
        //   return prevProducts.map(p => {
        //     const deliveredQty = card.products
        //       .filter(cp => cp.productId === p.productId)
        //       .reduce((sum, cp) => sum + cp.quantity, 0);

        //     return p;
        //   });
        // });

      } else {
        toast.error(result.message || 'Failed to verify delivery');
      }
    } catch (error) {
      console.error('Submit error:', error);
      toast.error('Failed to verify delivery');
    } finally {
      setSubmitting(false);
    }
  };

  const scrollToNextCard = (cardId: number) => {
    const currentIndex = deliveryCards.findIndex(c => c.id === cardId);
    const nextPendingIndex = deliveryCards.findIndex(
      (c, idx) => idx > currentIndex && c.status === 'Pending'
    );
    if (nextPendingIndex !== -1) {
      setCurrentCardIndex(nextPendingIndex);
    }
  }

  const updateProductQuantity = (id: number, pIndex: number, quantity: number) => {
    setDeliveryCards(deliveryCards.map(card => {
      if (card.id === id) {
        const updatedProducts = [...card.products];
        updatedProducts[pIndex] = { ...updatedProducts[pIndex], quantity };
        const newBill = updatedProducts.reduce((sum, p) => sum + (p.quantity * p.price), 0);
        return { ...card, products: updatedProducts, bill: newBill };
      }
      return card;
    }))
  }

  const fetchDeliveryData = async () => {
    try {
      const filterApplied = selectedWorker || selectedCustomer || selectedArea;

      if (!filterApplied) {
        setDeliveryCards([]);
        setProducts([]);
        setReturnProducts([]);
        setCashCollected(0);
        return;
      }

      setLoading(true);

      const filterParams = {
        workerId: selectedWorker,
        customerId: selectedCustomer,
        areaId: selectedArea,
        date: selectedDate.toISOString()
      };

      const deliveriesRes = await dailyVerificationService.overview(filterParams);

      if (deliveriesRes.success) {
        const data: APIResponse = deliveriesRes.data;
        setDeliveryCards(data.deliveryCards);
        setProducts(data.products);
        setReturnProducts(data.return.products);
        setCashCollected(data.cashData.cashCollected);
      }
    } catch (error) {
      console.error('Fetch error:', error);
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDeliveryData()
  }, [selectedWorker, selectedCustomer, selectedArea, selectedDate])

  useEffect(() => {
  const { expectedPayment, collectedPayment } = deliveryCards.reduce(
    (acc, card) => {
      if (card.customerType === CustomerClassification.B2C) {
        acc.expectedPayment += card.bill;

        if (card.status === 'Confirmed') {
          acc.collectedPayment += card.bill;
        }
      }
      return acc;
    },
    { expectedPayment: 0, collectedPayment: 0 }
  );

  setExpectedPayment(expectedPayment);
  setCollectedPayment(collectedPayment);
}, [deliveryCards]);


  const clearFilters = () => {
    setSelectedWorker(0)
    setSelectedCustomer(0)
    setSelectedArea(0)
  }

  const getApprovedQuantity = (productId: number) => {
    return deliveryCards
      .filter(card => card.status === 'Confirmed')
      .flatMap(card => card.products)
      .filter(p => p.productId === productId)
      .reduce((sum, p) => sum + p.quantity, 0);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <UtilityHeader
        title="Data Verification"
        backTitle="← Dashboard"
        backURL="/dashboard"
      />

      <div className='mx-5'>
        {/* Date and Filters Row */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '8px',
          padding: '12px 20px',
          border: '2px solid #d0d0d0',
          marginTop: '12px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '20px'
        }}>
          {/* Date Filter */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '4px 12px',
            backgroundColor: '#f5f5f5',
            borderRadius: '6px',
            border: '1px solid #e0e0e0'
          }}>
            <label style={{ fontWeight: '600', color: '#333', fontSize: '14px' }}>Date:</label>
            <input
              type="date"
              value={selectedDate.toISOString().split('T')[0]}
              onChange={(e) => setSelectedDate(new Date(e.target.value))}
              style={{
                padding: '6px 8px',
                border: 'none',
                outline: 'none',
                fontSize: '14px',
                fontWeight: '500',
                backgroundColor: 'transparent',
                cursor: 'pointer'
              }}
            />
          </div>

          <div style={{ width: '1px', height: '30px', backgroundColor: '#d0d0d0' }}></div>

          {/* Worker Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label style={{ fontSize: '14px', fontWeight: '500', color: '#666' }}>Worker *</label>
            <select
              value={selectedWorker}
              onChange={(e) => setSelectedWorker(Number(e.target.value))}
              style={{
                padding: '8px 32px 8px 12px',
                border: '2px solid #ccc',
                borderRadius: '6px',
                outline: 'none',
                backgroundColor: 'white',
                fontWeight: '600',
                fontSize: '14px',
                cursor: 'pointer'
              }}
            >
              <option value={0}>Select Worker</option>
              {workers.map(worker => (
                <option key={worker.id} value={worker.id}>{worker.name}</option>
              ))}
            </select>
          </div>

          {/* Customer Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label style={{ fontSize: '14px', fontWeight: '500', color: '#666' }}>Customer</label>
            <select
              value={selectedCustomer}
              disabled={selectedWorker === 0}
              onChange={(e) => setSelectedCustomer(Number(e.target.value))}
              style={{
                padding: '8px 32px 8px 12px',
                border: '2px solid #ccc',
                borderRadius: '6px',
                outline: 'none',
                backgroundColor: 'white',
                fontWeight: '600',
                fontSize: '14px',
                cursor: selectedWorker === 0 ? 'not-allowed' : 'pointer',
                opacity: selectedWorker === 0 ? 0.6 : 1
              }}
            >
              <option value={0}>Select Customer</option>
              {customers.map(customer => (
                <option key={customer.id} value={customer.id}>{customer.name}</option>
              ))}
            </select>
          </div>

          {/* Area Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label style={{ fontSize: '14px', fontWeight: '500', color: '#666' }}>Area</label>
            <select
              value={selectedArea}
              disabled={selectedWorker === 0}
              onChange={(e) => setSelectedArea(Number(e.target.value))}
              style={{
                padding: '8px 32px 8px 12px',
                border: '2px solid #ccc',
                borderRadius: '6px',
                outline: 'none',
                backgroundColor: 'white',
                fontWeight: '600',
                fontSize: '14px',
                cursor: selectedWorker === 0 ? 'not-allowed' : 'pointer',
                opacity: selectedWorker === 0 ? 0.6 : 1
              }}
            >
              <option value={0}>Select Area</option>
              {areas.map(area => (
                <option key={area.id} value={area.id}>{area.name}</option>
              ))}
            </select>
          </div>

          {/* Clear Filters Button */}
          {!!(selectedWorker || selectedCustomer || selectedArea) && (
            <button
              onClick={clearFilters}
              className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-md text-sm font-medium transition-colors"
            >
              Clear Filters
            </button>
          )}
        </div>

        <div className="p-6 space-y-6">
          {/* Products Summary Cards */}
          {products.length > 0 && (
            <div style={{
              display: 'flex',
              gap: '16px',
              overflowX: 'auto',
              paddingBottom: '10px'
            }}>
              {products.map((product, idx) => (
                <div
                  key={idx + new Date().getMilliseconds()}
                  style={{
                    backgroundColor: 'white',
                    borderRadius: '12px',
                    border: '2px solid #e0e0e0',
                    padding: '6px',
                    minWidth: '180px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
                  }}
                >
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.productName}
                      style={{
                        width: '60px',
                        height: '60px',
                        objectFit: 'cover',
                        borderRadius: '8px',
                        border: '1px solid #e0e0e0'
                      }}
                    />
                  ) : (
                    <div style={{
                      width: '60px',
                      height: '60px',
                      backgroundColor: '#f5f5f5',
                      borderRadius: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '32px',
                      border: '1px solid #e0e0e0'
                    }}>
                      📦
                    </div>
                  )}
                  <div style={{ textAlign: 'center', width: '100%' }}>
                    <div style={{
                      fontSize: '14px',
                      fontWeight: '600',
                      color: '#333',
                      marginBottom: '8px',
                      lineHeight: '1.3'
                    }}>
                      {product.productName}
                    </div>
                    <div style={{
                      fontSize: '16px',
                      fontWeight: 'bold',
                      color: '#2563eb',
                      padding: '6px 12px',
                      backgroundColor: '#eff6ff',
                      borderRadius: '6px',
                      border: '1px solid #bfdbfe'
                    }}>
                      {getApprovedQuantity(product.productId)} / {product.workerTakenQuantity}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Payment Summary */}
          {deliveryCards?.length > 0 && (
            <div style={{ display: 'flex', gap: '16px' }}>
              <div style={{
                backgroundColor: 'white',
                borderRadius: '8px',
                border: '2px solid #333',
                padding: '10px 20px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '12px'
              }}>
                <span style={{ fontSize: '14px', fontWeight: '600', color: '#333' }}>Expected Payment</span>
                <span style={{ fontSize: '16px', fontWeight: 'bold', color: '#333' }}>₹ {expectedPayment?.toFixed(2)}</span>
              </div>
              <div style={{
                backgroundColor: 'white',
                borderRadius: '8px',
                border: '2px solid #333',
                padding: '10px 20px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '12px'
              }}>
                <span style={{ fontSize: '14px', fontWeight: '600', color: '#333' }}>Collected Payment</span>
                <span style={{ fontSize: '16px', fontWeight: 'bold', color: '#333' }}>₹ {collectedPayment?.toFixed(2)}</span>
              </div>
            </div>
          )}

          {/* Cards Display */}
          {!(selectedWorker || selectedCustomer || selectedArea) ? (
            <div style={{
              backgroundColor: '#e3f2fd',
              border: '2px solid #90caf9',
              borderRadius: '12px',
              padding: '48px',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '64px', marginBottom: '16px' }}>🔍</div>
              <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: '#1565c0', marginBottom: '8px' }}>
                Please Apply Any Filter
              </h3>
              <p style={{ color: '#1976d2' }}>Select Any Worker, Customer Or Area to view deliveries</p>
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : deliveryCards.length === 0 ? (
            <div style={{
              backgroundColor: '#fff9e6',
              border: '2px solid #ffd966',
              borderRadius: '12px',
              padding: '48px',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '64px', marginBottom: '16px' }}>📦</div>
              <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: '#b8860b', marginBottom: '8px' }}>
                No Data Available
              </h3>
              <p style={{ color: '#daa520' }}>There are no deliveries for the selected filters</p>
            </div>
          ) : (
            <div
              ref={cardsContainerRef}
              style={{
                display: 'flex',
                gap: '40px',
                overflowX: 'auto',
                scrollBehavior: 'smooth',
                paddingBottom: '20px',
                marginBottom: '20px'
              }}
            >
              {deliveryCards.map((card, index) => (
                <DeliveryCardComponent
                  scrollToNextCard={scrollToNextCard}
                  key={card.id + card.customerName}
                  card={card}
                  selectedDate={selectedDate}
                  index={index}
                  cardRefs={cardRefs}
                  currentCardIndex={currentCardIndex}
                  isEditing={isEditing}
                  setIsEditing={setIsEditing}
                  confirmCard={confirmCard}
                  updateProductQuantity={updateProductQuantity}
                  isReturn={false}
                />
              ))}
              <ReturnCardComponent
                returnProducts={returnProducts}
                currentCardIndex={currentCardIndex}
                index={deliveryCards.length}
                cardRefs={cardRefs}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
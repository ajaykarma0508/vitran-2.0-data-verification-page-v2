import { DeliveryCard } from "@/lib/api/daily-verification";
import Image from "next/image";

export const DeliveryCardComponent = ({
    card,
    selectedDate,
    index,
    currentCardIndex,
    cardRefs,
    updateProductQuantity,
    confirmCard,
    isEditing,
    setIsEditing,
    isReturn,
    scrollToNextCard,
}: {
    card: DeliveryCard;
    selectedDate: Date;
    index: number;
    currentCardIndex: number;
    cardRefs: React.RefObject<(HTMLDivElement | null)[]>;
    updateProductQuantity: (cardId: number, productIndex: number, quantity: number) => void;
    confirmCard: (cardId: number) => void;
    isEditing: { [key: number]: boolean };
    setIsEditing: React.Dispatch<React.SetStateAction<{ [key: number]: boolean }>>;
    isReturn: boolean
    scrollToNextCard: (cardId: number) => void;
}) => {

    const isToday = new Date(selectedDate).toDateString() === new Date().toDateString()
    const isCurrent = index === currentCardIndex
    const isConfirmed = card.status === 'Confirmed'

    return (
        <div
            key={card.id}
            ref={el => {
                cardRefs.current[index] = el ?? null
            }}
            onClick={() => {
                if (!isCurrent) {
                    scrollToNextCard(index);
                }
            }}
            className={`
                bg-white rounded-xl flex-shrink-0 transition-all duration-300 ease-in-out
                ${isConfirmed ? 'border-[3px] border-green-300 opacity-70' :
                    isCurrent ? 'border-[3px] border-blue-400' : 'border-[3px] border-gray-300'}
                ${isCurrent ? 'w-[420px] scale-100' : 'w-90 scale-95'}
            `}
        >
            {/* Card Header */}
            <div className='pt-5 pb-3 px-6 text-center'>
                <div className="mb-2">
                    <h2 className='font-bold text-black text-3xl m-0 mb-1'>
                        {card.customerName}
                    </h2>
                </div>
                <div className="flex gap-2 justify-between">
                    <div className="text-start font-bold">
                        <div className="text-lg text-gray-400">
                            {card.area}
                        </div>
                        <div className="text-lg text-gray-400">
                            {card?.phone ? card.phone : "---"}
                        </div>
                    </div>
                    {/* Bill Amount */}
                    <div className="bg-green-50 border-2 border-green-500 rounded-lg text-center flex items-center justify-center">
                        <span className="text-lg font-bold text-green-700 ml-2">₹ </span>
                        <input
                            className="w-20 text-lg font-bold text-green-700 bg-transparent outline-none text-center"
                            type="number"
                            value={card.bill}
                            disabled={!isEditing[card.id]}
                            onChange={(e) => {
                                updateProductQuantity(card.id, index, Number(e.target.value))
                            }}
                        />
                    </div>

                </div>
            </div>

            {/* Card Content */}
            <div className="px-6 pb-5">
                {/* Products */}
                <div className="mb-4 h-[280px] overflow-y-auto flex flex-col gap-2.5">
                    {card.products.map((product, pIndex) => (
                        <div
                            key={pIndex}
                            className={`border-2 ${isConfirmed ? 'border-[3px] border-green-300' :
                                isCurrent ?
                                    'border-[3px] border-blue-400' :
                                    'border-[3px] border-gray-300'} 
                                rounded-lg p-3 bg-gray-50 flex items-center gap-3`}
                        >
                            <div className="w-10 h-10 bg-white border border-gray-300 rounded flex items-center justify-center flex-shrink-0">
                                {
                                    product.imageUrl ?
                                        <Image
                                            src={product.imageUrl}
                                            alt={product.productName}
                                            width={50}
                                            height={50}
                                        />
                                        :
                                        <span className="text-xl">📦</span>
                                }
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="text-sm font-bold text-gray-800 mb-0.5">
                                    {product.productName}
                                </div>
                                <div className="text-xs text-gray-500">
                                    ₹ {product.price}/packet
                                </div>
                            </div>
                            <input
                                type="number"
                                value={product.quantity}
                                onChange={(e) => updateProductQuantity(card.id, pIndex, parseInt(e.target.value) || 0)}
                                className="w-20 px-3 py-2 border-2 border-gray-300 rounded-md text-center font-semibold text-base outline-none focus:border-blue-400 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-100"
                                min="0"
                                disabled={isConfirmed || !isEditing[card.id]}
                            />
                        </div>
                    ))}
                </div>

                {/* Action Buttons */}
                {isConfirmed ? (
                    <button
                        disabled
                        className="w-full py-3.5 bg-green-400 text-white rounded-lg border-none font-semibold text-base cursor-not-allowed"
                    >
                        Confirmed
                    </button>
                ) : (
                    <div className="flex gap-3">
                        {
                            isToday &&
                            <>
                                {
                                    !isReturn &&
                                    <button
                                        className="flex-1 py-3.5 bg-amber-400 text-white rounded-lg border-none font-semibold text-base cursor-pointer transition-all duration-200 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed"
                                        disabled={!isToday}
                                        onClick={() => setIsEditing({ ...isEditing, [card.id]: !isEditing[card.id] })}
                                        title={isToday ? 'Edit' : 'Records cannot be edited after the day of delivery'}
                                    >
                                        {isEditing[card.id] ? 'Now Editing' : 'Edit'}
                                    </button>
                                }
                                <button
                                    onClick={() => confirmCard(card.id)}
                                    className="flex-1 py-3.5 bg-blue-500 text-white rounded-lg border-none font-semibold text-base cursor-pointer transition-all duration-200 hover:bg-blue-600"
                                >
                                    Confirm
                                </button>
                            </>
                        }
                    </div>
                )}
            </div>
        </div>
    )
}
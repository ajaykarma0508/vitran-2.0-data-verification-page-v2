import { ReturnProduct } from "@/lib/api/daily-verification";
import Image from "next/image";

export const ReturnCardComponent = ({
    returnProducts,
    currentCardIndex,
    index,
    cardRefs,
}: {
    returnProducts: ReturnProduct[]
    index: number
    currentCardIndex: number
    cardRefs: React.RefObject<(HTMLDivElement | null)[]>;
}) => {

    const isCurrent = index === currentCardIndex

    return (
        <div
            ref={el => {
                cardRefs.current[index] = el ?? null
            }}
            className={`
                bg-white rounded-xl flex-shrink-0 transition-all duration-300 ease-in-out
                ${isCurrent ? 'border-[3px] border-blue-400' : 'border-[3px] border-gray-300'}
                ${isCurrent ? 'w-[420px] scale-100' : 'w-80 scale-95'}
            `}
        >
            {/* Card Header */}
            <div className='pt-5 pb-3 px-6 text-center'>
                <h2 className='font-bold text-black text-3xl m-0 mb-1'>
                    Return
                </h2>
            </div>

            {/* Card Content */}
            <div className="px-6 pb-5">
                {/* Products */}
                <div className="mb-4 flex flex-col gap-2.5 max-h-[280px] overflow-y-auto">
                    {returnProducts.map((product, pIndex) => (
                        <div
                            key={pIndex}
                            className={`border-2 ${isCurrent ? 'border-[3px] border-blue-400' : 'border-[3px] border-gray-300'} rounded-lg p-3 bg-gray-50 flex items-center gap-3`}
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
                                disabled
                                className="w-20 px-3 py-2 border-2 border-gray-300 rounded-md text-center font-semibold text-base outline-none focus:border-blue-400 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-100"
                                min="0"
                            />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}
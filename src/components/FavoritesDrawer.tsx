import { Heart, ShoppingCart, Trash2, X } from 'lucide-react';
import { useMall } from '../store/MallContext';

export function FavoritesDrawer() {
  const {
    activeModal,
    setActiveModal,
    favorites,
    products,
    member,
    toggleFavorite,
    openProductDetail,
    openSkuSheet,
    setActiveTab,
  } = useMall();

  if (activeModal.type !== 'favorites') return null;

  const close = () => setActiveModal({ type: 'none' });
  const savedProducts = favorites
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center bg-black/55 animate-fade-in"
      onClick={close}
    >
      <div
        className="flex max-h-[82%] w-full flex-col rounded-t-2xl bg-[#F5F6F8] animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between rounded-t-2xl border-b border-slate-100 bg-white px-4 py-3.5">
          <div className="flex items-center gap-2">
            <Heart size={16} className="fill-[#E12B38] text-[#E12B38]" />
            <h3 className="text-[15px] font-bold text-slate-900">
              我的收藏 ({savedProducts.length})
            </h3>
          </div>
          <button
            type="button"
            aria-label="关闭收藏列表"
            onClick={close}
            className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="no-scrollbar flex-1 overflow-y-auto p-3">
          {savedProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <Heart size={42} className="text-slate-300" strokeWidth={1.3} />
              <p className="mt-3 text-[13px] text-slate-400">还没有收藏过心仪装备哦</p>
              <button
                type="button"
                onClick={() => {
                  close();
                  setActiveTab('home');
                }}
                className="mt-4 rounded-full border border-[#E12B38] px-6 py-1.5 text-[12px] font-semibold text-[#E12B38]"
              >
                去首页挑选
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {savedProducts.map((p) => {
                const displayPrice = member.isActivated ? p.memberPrice : p.price;
                return (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 rounded-xl bg-white p-2.5 shadow-2xs"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        close();
                        openProductDetail(p.id);
                      }}
                      className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#F5F6F8]"
                    >
                      <img
                        src={p.images[0]}
                        alt={p.shortTitle}
                        className="h-full w-full object-cover"
                      />
                    </button>

                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => {
                          close();
                          openProductDetail(p.id);
                        }}
                        className="line-clamp-2 text-left text-[12.5px] font-semibold text-slate-800"
                      >
                        {p.title}
                      </button>
                      <div className="mt-1 text-[10.5px] text-slate-400">
                        {p.brandName} · 已售 {p.sales}+
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-[15px] font-black text-[#E12B38]">
                          ¥{displayPrice.toFixed(2)}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label="取消收藏"
                            onClick={() => void toggleFavorite(p.id)}
                            className="rounded-full border border-slate-200 p-1.5 text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              close();
                              openSkuSheet(p, 'cart');
                            }}
                            className="inline-flex items-center gap-1 rounded-full bg-[#E12B38] px-3 py-1 text-[11px] font-bold text-white"
                          >
                            <ShoppingCart size={12} /> 加购
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, LayoutGrid, Search, User, ShoppingCart } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';

const MobileBottomTabBar = ({ onSearchTabClick }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { cartItems } = useCart();
  const { user } = useAuth();
  
  const currentPath = location.pathname;
  const totalCartQty = cartItems.reduce((acc, item) => acc + (item.quantity || 1), 0);

  const tabs = [
    { label: 'Home', icon: Home, path: '/' },
    { label: 'Categories', icon: LayoutGrid, path: '/categories' },
    { label: 'Search', icon: Search, path: '/search', isSearch: true },
    { label: 'Account', icon: User, path: user ? '/profile' : '/login', isAccount: true },
    { label: 'Cart', icon: ShoppingCart, path: '/cart', isCart: true },
  ];

  const handleTabClick = (tab, e) => {
    e.preventDefault();
    if (tab.isSearch) {
      if (onSearchTabClick) {
        onSearchTabClick();
      } else {
        navigate('/medicines');
      }
      return;
    }

    if (tab.isAccount) {
      navigate(user ? '/profile' : '/login');
      return;
    }

    navigate(tab.path);
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-white flex flex-col select-none touch-manipulation">
      {/* Tab Row */}
      <div className="h-16 flex items-center justify-around px-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.isSearch 
            ? currentPath === '/search'
            : tab.isAccount
              ? (currentPath === '/profile' || currentPath === '/login' || currentPath === '/signup' || currentPath === '/forgot-password')
              : tab.path === '/' 
                ? currentPath === '/' 
                : currentPath.startsWith(tab.path);

          return (
            <button
              key={tab.label}
              type="button"
              onClick={(e) => handleTabClick(tab, e)}
              className="flex flex-col items-center justify-center flex-1 h-full py-1 transition-all active:scale-95 cursor-pointer touch-manipulation group"
            >
              {/* Active Pill Container */}
              <div 
                className={`relative flex items-center justify-center h-8 px-4 rounded-full transition-all duration-200 ${
                  isActive 
                    ? 'bg-slate-100 text-black' 
                    : 'text-black/80 hover:text-black'
                }`}
              >
                <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
                
                {tab.isCart && totalCartQty > 0 && (
                  <span className="absolute -top-1 -right-1 bg-[#EF4444] text-white font-black text-[9px] h-4.5 min-w-[18px] px-1 rounded-full flex items-center justify-center border-2 border-white shadow-xs animate-pulse">
                    {totalCartQty}
                  </span>
                )}
              </div>

              {/* Tab Label */}
              <span 
                className={`text-[10px] tracking-tight mt-0.5 uppercase transition-colors ${
                  isActive 
                    ? 'font-black text-black' 
                    : 'font-semibold text-black/80'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default MobileBottomTabBar;

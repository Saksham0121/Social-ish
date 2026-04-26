import React, { useEffect, useState } from 'react';
import { CircleUserRound, Menu, X } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/authContext';

const links = [
    { to: '/', label: 'Home' },
    { to: '/profile', label: 'Profile' },
    { to: '/friendspage', label: 'Friends' },
    { to: '/aboutus', label: 'About Us' },
    { to: '/help', label: 'Help' }
];

const Navbar = () => {
    const { currentUser, logout } = useAuth();
    const [menuOpen, setMenuOpen] = useState(false);

    useEffect(() => {
        if (!menuOpen) return undefined;
        const onKeyDown = (e) => e.key === 'Escape' && setMenuOpen(false);
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [menuOpen]);

    const closeMenu = () => setMenuOpen(false);

    return (
        <nav className="relative z-40 flex justify-between items-center px-4 py-3 sm:p-4 shadow-light">
            <Link to="/" className="text-3xl font-darumadrop text-[#DAAA64] transition-all duration-300 hover:text-amber-700 hover:scale-110 hover:rotate-2 whitespace-nowrap">
                Social-ish
            </Link>

            <div className="hidden lg:flex items-center gap-1 rounded-full border border-[#E6D8C3] bg-[#FFFDF8]/70 p-1 backdrop-blur-sm">
                {links.map(({ to, label }) => (
                    <NavLink
                        key={to}
                        to={to}
                        end
                        className={({ isActive }) => `rounded-full px-4 py-1.5 text-xl font-darumadrop whitespace-nowrap transition-colors duration-200 ${isActive ? 'bg-[#3A220E] text-[#FFFDF8]' : 'text-[#3A220E] hover:bg-[#F3E3C4]'}`}
                    >
                        {label}
                    </NavLink>
                ))}
            </div>

            <div className="hidden lg:flex items-center space-x-4">
                {!currentUser ? (
                    <>
                        <Link to="/login" className="font-bold hover:text-amber-700">Login</Link>
                        <Link to="/signup" className="font-bold hover:text-amber-700">Signup</Link>
                    </>
                ) : (
                    <>
                        <Link to="/profile" aria-label="Profile">
                            <CircleUserRound className="text-black hover:text-amber-700 cursor-pointer" />
                        </Link>
                        <button onClick={logout} className="font-bold hover:text-amber-700">Logout</button>
                    </>
                )}
            </div>

            <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
                aria-controls="mobile-nav"
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                className="lg:hidden rounded-full p-2 text-[#3A220E] hover:bg-amber-100/70 transition-colors"
            >
                {menuOpen ? <X size={28} /> : <Menu size={28} />}
            </button>

            {menuOpen && (
                <div
                    id="mobile-nav"
                    className="lg:hidden absolute right-4 left-4 sm:left-auto sm:w-72 top-full mt-1 rounded-2xl bg-[#F3E9DA] border border-[#B29A86]/60 shadow-xl p-3"
                >
                    {links.map(({ to, label }) => (
                        <Link
                            key={to}
                            to={to}
                            onClick={closeMenu}
                            className="block rounded-xl px-4 py-3 text-2xl font-darumadrop text-[#3A220E] hover:bg-amber-100"
                        >
                            {label}
                        </Link>
                    ))}
                    <div className="mt-2 border-t border-[#B29A86]/50 pt-2 flex gap-2">
                        {!currentUser ? (
                            <>
                                <Link to="/login" onClick={closeMenu} className="flex-1 rounded-xl px-4 py-3 text-center font-bold hover:bg-amber-100">Login</Link>
                                <Link to="/signup" onClick={closeMenu} className="flex-1 rounded-xl px-4 py-3 text-center font-bold bg-[#3A220E] text-white hover:bg-black">Signup</Link>
                            </>
                        ) : (
                            <button
                                onClick={() => {
                                    closeMenu();
                                    logout();
                                }}
                                className="flex-1 rounded-xl px-4 py-3 text-left font-bold hover:bg-amber-100"
                            >
                                Logout
                            </button>
                        )}
                    </div>
                </div>
            )}
        </nav>
    );
};

export default Navbar;

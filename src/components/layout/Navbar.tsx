import { useState, FormEvent } from 'react';
import { Link, useNavigate } from "@/lib/routing/router-compat";
import { Menu, X, Search, User, Ticket, LayoutDashboard, Wallet, LifeBuoy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { useTenant } from '@/hooks/useTenant';
import { useBranding } from '@/components/branding/BrandingProvider';

export function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { user } = useAuth();
  const { isSuperAdmin, isPlatformAdmin } = useTenant();
  const navigate = useNavigate();
  const branding = useBranding();

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/cinema?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
      setIsSearchOpen(false);
    }
  };

  const navLinks = [
    { label: 'Home', href: '/' },
    { label: 'Live', href: '/cinema?type=live' },
    { label: 'Schedule', href: '/cinema?view=schedule' },
    { label: 'Originals', href: '/cinema#catalogue' },
    { label: 'Creators', href: '/producers' },
    { label: 'Demos', href: '/demos' },
  ];

  const isAdmin = isSuperAdmin || isPlatformAdmin;

  return (
    <nav data-testid="desktop-primary-navigation" className="fixed top-0 le¶»§q«^
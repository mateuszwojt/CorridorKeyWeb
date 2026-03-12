"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { 
  Home, 
  Upload, 
  FolderOpen, 
  Settings, 
  Play, 
  BarChart3,
  HelpCircle 
} from 'lucide-react';

const navigationItems = [
  {
    title: 'Dashboard',
    href: '/',
    icon: Home,
    description: 'Main workspace and overview'
  },
  {
    title: 'Upload',
    href: '/upload',
    icon: Upload,
    description: 'Add new media files'
  },
  {
    title: 'Projects',
    href: '/projects',
    icon: FolderOpen,
    description: 'Manage your projects'
  },
  {
    title: 'Processing',
    href: '/processing',
    icon: Play,
    description: 'Monitor active jobs'
  },
  {
    title: 'Exports',
    href: '/exports',
    icon: BarChart3,
    description: 'View completed exports'
  },
  {
    title: 'Settings',
    href: '/settings',
    icon: Settings,
    description: 'Application preferences'
  }
];

export const Navigation: React.FC = () => {
  const pathname = usePathname();

  return (
    <nav className="w-64 bg-[#1A1900] border-r border-[#2A2910] p-4">
      <div className="space-y-2">
        <div className="mb-6">
          <h2 
            className="text-lg font-bold tracking-wider text-[#FFF203]"
            style={{ 
              fontFamily: '"Gagarin", "Open Sans", sans-serif',
              letterSpacing: '0.2em'
            }}
          >
            CORRIDORKEY
          </h2>
          <p className="text-xs text-[#999980] mt-1">
            AI Green Screen Removal
          </p>
        </div>

        <div className="space-y-1">
          {navigationItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant="ghost"
                  className={cn(
                    "w-full justify-start text-left h-12 px-3 rounded-none",
                    isActive 
                      ? "bg-[#2A2910] text-[#FFF203] border-l-2 border-[#FFF203]" 
                      : "text-[#E0E0E0] hover:bg-[#2A2910] hover:text-[#FFF203]"
                  )}
                >
                  <Icon className="h-5 w-5 mr-3" />
                  <div className="flex flex-col items-start">
                    <span className="font-medium">{item.title}</span>
                    <span className="text-xs text-[#999980]">{item.description}</span>
                  </div>
                </Button>
              </Link>
            );
          })}
        </div>

        <div className="mt-8 pt-8 border-t border-[#2A2910]">
          <Button
            variant="ghost"
            className="w-full justify-start text-left h-12 px-3 rounded-none text-[#E0E0E0] hover:bg-[#2A2910] hover:text-[#FFF203]"
          >
            <HelpCircle className="h-5 w-5 mr-3" />
            <div className="flex flex-col items-start">
              <span className="font-medium">Help & Support</span>
              <span className="text-xs text-[#999980]">Documentation and tutorials</span>
            </div>
          </Button>
        </div>
      </div>
    </nav>
  );
};

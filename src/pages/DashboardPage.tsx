'use client'

import * as React from 'react'
import { Link } from 'react-router-dom'
import { TrendingUp, Users, FileText, DollarSign, ArrowUpRight, ArrowDownRight, Building2, Calendar, MessageSquare, BarChart3, CreditCard, Bell, Plus } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useDashboardStats } from '@/hooks/useQueries'
import { formatCurrency } from '@/lib/utils'

const statCards = [
  { name: 'Total Leads', value: 'totalLeads', icon: Users, color: 'bg-blue-500', trend: '+12%', trendUp: true },
  { name: 'New Leads', value: 'newLeads', icon: Users, color: 'bg-green-500', trend: '+8%', trendUp: true },
  { name: 'Active Contracts', value: 'activeContracts', icon: FileText, color: 'bg-purple-500', trend: '+5%', trendUp: true },
  { name: 'Total Revenue', value: 'totalRevenue', icon: DollarSign, color: 'bg-orange-500', trend: '+23%', trendUp: true, isCurrency: true },
]

const quickActions = [
  { name: 'New Lead', href: '/leads/new', icon: Plus, color: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' },
  { name: 'New Project', href: '/projects/new', icon: Building2, color: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400' },
  { name: 'Create Contract', href: '/contracts/new', icon: FileText, color: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400' },
  { name: 'Schedule Meeting', href: '/calendar/new', icon: Calendar, color: 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400' },
]

export function DashboardPage() {
  const { data: stats, isLoading, error } = useDashboardStats()

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="pt-6">
                <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                <div className="h-8 bg-muted rounded w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          {[...Array(7)].map((_, i) => (
            <Card key={i} className="animate-pulse h-40" />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-destructive">Failed to load dashboard data</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">Overview of your CRM performance</p>
        </div>
        <Button asChild>
          <Link to="/leads/new"><Plus className="mr-2 h-4 w-4" /> New Lead</Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.name}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.name}</CardTitle>
              <div className={stat.color + ' p-2 rounded-lg'}>
                <stat.icon className="h-4 w-4 text-white" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stat.isCurrency && stats ? formatCurrency(stats[stat.value as keyof typeof stats] as number) : stats?.[stat.value as keyof typeof stats] || 0}
              </div>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                {stat.trendUp ? <ArrowUpRight className="h-3 w-3 text-green-500" /> : <ArrowDownRight className="h-3 w-3 text-red-500" />}
                <span className={stat.trendUp ? 'text-green-500' : 'text-red-500'}>{stat.trend}</span>
                <span>vs last month</span>
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Revenue Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 flex items-end justify-around gap-2">
              {stats?.monthlyRevenue?.slice(-6).map((item, index) => (
                <div key={index} className="flex-1 flex flex-col items-center">
                  <div
                    className="w-full bg-primary rounded-t transition-all hover:bg-primary/80"
                    style={{ height: `${Math.max((item.revenue / (Math.max(...stats.monthlyRevenue.map(m => m.revenue)) || 1)) * 100, 10)}%` }}
                  />
                  <span className="text-xs text-muted-foreground mt-2">{item.month}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Leads by Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(stats?.leadsByStatus || {}).map(([status, count]) => (
                <div key={status} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">{status.replace('_', ' ')}</Badge>
                  </div>
                  <span className="font-medium">{count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-7 lg:col-span-4">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {quickActions.map((action) => (
                <Link key={action.name} to={action.href}>
                  <Button variant="outline" className="w-full h-20 flex-col gap-2">
                    <div className={cn('p-3 rounded-xl', action.color)}>
                      <action.icon className="h-6 w-6" />
                    </div>
                    <span className="text-sm font-medium">{action.name}</span>
                  </Button>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-7 lg:col-span-3">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats?.recentActivities?.slice(0, 5).map((activity) => (
                <div key={activity.id} className="flex items-start gap-3 p-3 rounded-lg hover:bg-muted/50">
                  <div className="p-2 rounded-full bg-primary/10">
                    <Users className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{activity.title}</p>
                    <p className="text-xs text-muted-foreground">{activity.description}</p>
                    <p className="text-xs text-muted-foreground">{new Date(activity.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
              ))}
              {(stats?.recentActivities?.length || 0) === 0 && (
                <p className="text-center text-muted-foreground py-4">No recent activity</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
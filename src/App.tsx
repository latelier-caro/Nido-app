import { useState } from 'react';
import { AuthScreen } from './components/auth/AuthScreen';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { OfflineIndicator } from './components/common/PWAControls';
import { ToastContainer } from './components/common/UIPrimitives';
import { TodayDashboard } from './components/dashboard/TodayDashboard';
import { AppLayout } from './components/layout/AppLayout';
import { CalendarModule } from './components/modules/CalendarModule';
import { ListsModule, type ListsSubTab } from './components/modules/ListsModule';
import { MedicalModule } from './components/modules/MedicalModule';
import { TasksModule } from './components/modules/TasksModule';
import { TransportsModule } from './components/modules/TransportsModule';
import { ProfileSelector } from './components/profiles/ProfileSelector';
import { useFamilyData } from './hooks/useFamilyData';
import type { AppSection } from './types/family';

export default function App() {
  const {
    session,
    authReady,
    dataLoading,
    dataset,
    activeMember,
    lastRoleSelected,
    toasts,
    dismissToast,
    notificationPermission,
    notificationsEnabled,
    requestNotificationsPermission,
    loginWithGoogle,
    login,
    register,
    logout,
    selectMember,
    clearActiveMember,
    saveMember,
    deleteMember,
    toggleLargeView,
    claimTransport,
    toggleTransportCompleted,
    saveTransport,
    deleteTransport,
    toggleAvailability,
    saveEvent,
    deleteEvent,
    saveMedicalAppointment,
    deleteMedicalAppointment,
    addShoppingItem,
    toggleShoppingItem,
    deleteShoppingItem,
    clearCheckedShoppingItems,
    saveGiftItem,
    deleteGiftItem,
    toggleTask,
    saveTask,
    deleteTask,
    toggleSantaCandidate,
    saveSantaWinner,
    resetSantaDraw,
  } = useFamilyData();

  const [activeSection, setActiveSection] = useState<AppSection>('inicio');
  const [listsSubTab, setListsSubTab] = useState<ListsSubTab>('super');

  if (!authReady || (session && dataLoading)) {
    return (
      <div className="min-h-screen bg-[#FBF9F5] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="font-display text-3xl font-bold text-[#1C2522]">Nido</p>
          <p className="text-base text-[#4B5853]">Cargando tu hogar en tiempo real...</p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      <OfflineIndicator />

      {!session ? (
        <AuthScreen
          onGoogleLogin={loginWithGoogle}
          onLogin={login}
          onRegister={register}
        />
      ) : !activeMember ? (
        <ProfileSelector
          family={dataset.family}
          members={dataset.members}
          lastRoleSelected={lastRoleSelected}
          notificationPermission={notificationPermission}
          notificationsEnabled={notificationsEnabled}
          onRequestNotificationsPermission={requestNotificationsPermission}
          onSelectMember={(member) => {
            selectMember(member);
            setActiveSection('inicio');
          }}
          onSaveMember={saveMember}
          onDeleteMember={deleteMember}
          onLogout={logout}
        />
      ) : (
        <AppLayout
          family={dataset.family}
          activeMember={activeMember}
          activeSection={activeSection}
          notificationPermission={notificationPermission}
          notificationsEnabled={notificationsEnabled}
          onRequestNotificationsPermission={requestNotificationsPermission}
          onNavigate={setActiveSection}
          onSwitchProfile={clearActiveMember}
          onToggleLargeView={() => toggleLargeView(activeMember.id)}
        >
          {activeSection === 'inicio' && (
            <TodayDashboard
              dataset={dataset}
              activeMember={activeMember}
              onNavigate={setActiveSection}
              onOpenSantaRaffle={() => {
                setListsSubTab('papanoel');
                setActiveSection('listas');
              }}
              onClaimTransport={claimTransport}
              onToggleTask={toggleTask}
            />
          )}

          {activeSection === 'traslados' && (
            <TransportsModule
              members={dataset.members}
              transports={dataset.transports}
              availability={dataset.availability}
              activeMember={activeMember}
              onClaimTransport={claimTransport}
              onToggleCompleted={toggleTransportCompleted}
              onSaveTransport={saveTransport}
              onDeleteTransport={deleteTransport}
              onToggleAvailability={toggleAvailability}
            />
          )}

          {activeSection === 'calendario' && (
            <CalendarModule
              members={dataset.members}
              events={dataset.events}
              activeMember={activeMember}
              onSaveEvent={saveEvent}
              onDeleteEvent={deleteEvent}
            />
          )}

          {activeSection === 'salud' && (
            <MedicalModule
              members={dataset.members}
              appointments={dataset.medicalAppointments}
              activeMember={activeMember}
              onSaveAppointment={saveMedicalAppointment}
              onDeleteAppointment={deleteMedicalAppointment}
            />
          )}

          {activeSection === 'listas' && (
            <ListsModule
              members={dataset.members}
              shoppingList={dataset.shoppingList}
              giftList={dataset.giftList}
              santaDraw={dataset.santaDraw}
              activeMember={activeMember}
              activeSubTab={listsSubTab}
              onChangeSubTab={setListsSubTab}
              onAddShoppingItem={addShoppingItem}
              onToggleShoppingItem={toggleShoppingItem}
              onDeleteShoppingItem={deleteShoppingItem}
              onClearCheckedShopping={clearCheckedShoppingItems}
              onSaveGiftItem={saveGiftItem}
              onDeleteGiftItem={deleteGiftItem}
              onToggleSantaCandidate={toggleSantaCandidate}
              onSaveSantaWinner={saveSantaWinner}
              onResetSantaDraw={resetSantaDraw}
            />
          )}

          {activeSection === 'tareas' && (
            <TasksModule
              members={dataset.members}
              tasks={dataset.tasks}
              activeMember={activeMember}
              onToggleTask={toggleTask}
              onSaveTask={saveTask}
              onDeleteTask={deleteTask}
            />
          )}
        </AppLayout>
      )}
    </ErrorBoundary>
  );
}

import { LightningElement, wire, track } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { NavigationMixin } from 'lightning/navigation';
import getOpportunities from '@salesforce/apex/OpportunityQuickLoggerController.getOpportunities';

export default class OpportunityQuickLogger extends NavigationMixin(LightningElement) {
    @track opportunities = [];
    @track selectedPhase = '';
    @track selectedOwner = '';
    @track isLoading = true;
    @track isModalOpen = false;
    @track selectedOppId = '';
    @track selectedOppName = '';

    // ==================== Wire ====================
    @wire(getOpportunities)
    wiredOpportunities({ error, data }) {
        this.isLoading = false;
        if (data) {
            this.opportunities = data.map(opp => ({
                ...opp,
                AccountName: opp.Account ? opp.Account.Name : '—',
                OwnerName: opp.Owner ? opp.Owner.Name : '—',
                AmountFormatted: opp.Amount
                    ? '¥' + Number(opp.Amount).toLocaleString('ja-JP')
                    : '—',
                recordUrl: `/lightning/r/Opportunity/${opp.Id}/view`,
                stageBadgeClass: this.getStageBadgeClass(opp.StageName)
            }));
        } else if (error) {
            this.showToast('エラー', '商談の取得に失敗しました', 'error');
        }
    }

    // ==================== フィルター用オプション ====================
    get phaseOptions() {
        const phases = [...new Set(this.opportunities.map(o => o.StageName).filter(Boolean))];
        return [
            { label: 'すべてのフェーズ', value: '' },
            ...phases.map(p => ({ label: p, value: p }))
        ];
    }

    get ownerOptions() {
        const owners = [...new Map(
            this.opportunities
                .filter(o => o.OwnerName && o.OwnerName !== '—')
                .map(o => [o.OwnerId, { label: o.OwnerName, value: o.OwnerId }])
        ).values()];
        return [
            { label: 'すべての担当者', value: '' },
            ...owners
        ];
    }

    // ==================== フィルタリング ====================
    get filteredOpportunities() {
        return this.opportunities.filter(opp => {
            const phaseMatch = !this.selectedPhase || opp.StageName === this.selectedPhase;
            const ownerMatch = !this.selectedOwner || opp.OwnerId === this.selectedOwner;
            return phaseMatch && ownerMatch;
        });
    }

    get hasOpportunities() {
        return this.filteredOpportunities.length > 0;
    }

    get filteredCount() {
        return this.filteredOpportunities.length;
    }

    get totalCount() {
        return this.opportunities.length;
    }

    // ==================== イベントハンドラー ====================
    handlePhaseChange(event) {
        this.selectedPhase = event.detail.value;
    }

    handleOwnerChange(event) {
        this.selectedOwner = event.detail.value;
    }

    handleResetFilter() {
        this.selectedPhase = '';
        this.selectedOwner = '';
    }

    handleRefresh() {
        this.isLoading = true;
        // refreshApex を使う場合は @wire の結果を保持して呼び出す
        // ここでは簡易的にリロード
        eval('$A.get("e.force:refreshView").fire()');
    }

    handleOpenModal(event) {
        this.selectedOppId = event.currentTarget.dataset.id;
        this.selectedOppName = event.currentTarget.dataset.name;
        this.isModalOpen = true;
    }

    handleCloseModal() {
        this.isModalOpen = false;
        this.selectedOppId = '';
        this.selectedOppName = '';
    }

    handleSaved(event) {
        const { type } = event.detail;
        const label = type === 'chatter' ? 'Chatter投稿' : '活動';
        this.showToast('成功', `${label}を記録しました`, 'success');
        this.isModalOpen = false;
    }

    // ==================== ユーティリティ ====================
    getStageBadgeClass(stage) {
        const map = {
            'Prospecting': 'badge-prospecting',
            'Qualification': 'badge-qualification',
            'Needs Analysis': 'badge-needs',
            'Value Proposition': 'badge-value',
            'Id. Decision Makers': 'badge-decision',
            'Perception Analysis': 'badge-perception',
            'Proposal/Price Quote': 'badge-proposal',
            'Negotiation/Review': 'badge-negotiation',
            'Closed Won': 'badge-won',
            'Closed Lost': 'badge-lost'
        };
        return map[stage] || '';
    }

    showToast(title, message, variant) {
        this.dispatchEvent(new ShowToastEvent({ title, message, variant }));
    }
}

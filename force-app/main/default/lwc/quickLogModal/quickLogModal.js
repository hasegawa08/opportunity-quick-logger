import { LightningElement, api, track } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import saveActivity from '@salesforce/apex/OpportunityQuickLoggerController.saveActivity';
import saveChatterPost from '@salesforce/apex/OpportunityQuickLoggerController.saveChatterPost';

export default class QuickLogModal extends LightningElement {
    @api opportunityId;
    @api opportunityName;

    // タブ状態
    @track activeTab = 'activity';

    // 活動共通
    @track activityType = 'action';
    @track activitySubject = '';
    @track activityComment = '';

    // 行動（Event）
    @track actionStartDateTime = '';
    @track actionEndDateTime = '';
    @track actionSubType = '';

    // ToDo
    @track todoDueDate = '';
    @track todoPriority = 'Normal';

    // Chatter
    @track chatterBody = '';

    // UI状態
    @track isSaving = false;

    // ==================== getter ====================
    get isActivityTab() { return this.activeTab === 'activity'; }
    get isChatterTab() { return this.activeTab === 'chatter'; }
    get isActionType() { return this.activityType === 'action'; }
    get isTodoType() { return this.activityType === 'todo'; }
    get isEventType() { return this.activityType === 'event'; }

    get tabClassActivity() {
        return this.activeTab === 'activity'
            ? 'tab-btn tab-btn_active'
            : 'tab-btn';
    }
    get tabClassChatter() {
        return this.activeTab === 'chatter'
            ? 'tab-btn tab-btn_active'
            : 'tab-btn';
    }

    get saveButtonLabel() {
        if (this.activeTab === 'chatter') return '投稿する';
        if (this.activityType === 'event') return '行動を登録';
        return this.activityType === 'action' ? '活動を保存' : 'ToDoを保存';
    }

    get activityTypeOptions() {
        return [
            { label: '活動の記録', value: 'action' },
            { label: 'ToDo（予定）', value: 'todo' },
            { label: '行動（カレンダー）', value: 'event' }
        ];
    }

    get actionSubTypeOptions() {
        return [
            { label: '電話', value: 'Call' },
            { label: '訪問', value: 'Visit' },
            { label: 'メール', value: 'Email' },
            { label: 'オンライン会議', value: 'Meeting' },
            { label: 'その他', value: 'Other' }
        ];
    }

    get priorityOptions() {
        return [
            { label: '高', value: 'High' },
            { label: '中', value: 'Normal' },
            { label: '低', value: 'Low' }
        ];
    }

    // ==================== タブ ====================
    handleTabActivity() { this.activeTab = 'activity'; }
    handleTabChatter() { this.activeTab = 'chatter'; }

    // ==================== 活動入力 ====================
    handleActivityTypeChange(e) { this.activityType = e.detail.value; }
    handleSubjectChange(e) { this.activitySubject = e.detail.value; }
    handleCommentChange(e) { this.activityComment = e.detail.value; }
    handleStartDateTimeChange(e) { this.actionStartDateTime = e.detail.value; }
    handleEndDateTimeChange(e) { this.actionEndDateTime = e.detail.value; }
    handleActionSubTypeChange(e) { this.actionSubType = e.detail.value; }
    handleDueDateChange(e) { this.todoDueDate = e.detail.value; }
    handlePriorityChange(e) { this.todoPriority = e.detail.value; }

    // ==================== Chatter入力 ====================
    handleChatterBodyChange(e) { this.chatterBody = e.detail.value; }

    // ==================== 保存 ====================
    async handleSave() {
        if (!this.validate()) return;

        this.isSaving = true;
        try {
            if (this.activeTab === 'chatter') {
                await saveChatterPost({
                    opportunityId: this.opportunityId,
                    body: this.chatterBody
                });
                this.dispatchEvent(new CustomEvent('saved', { detail: { type: 'chatter' } }));
            } else {
                await saveActivity({
                    opportunityId: this.opportunityId,
                    activityType: this.activityType,
                    subject: this.activitySubject,
                    comment: this.activityComment,
                    startDateTime: this.actionStartDateTime || null,
                    endDateTime: this.actionEndDateTime || null,
                    subType: this.actionSubType || null,
                    dueDate: this.todoDueDate || null,
                    priority: this.todoPriority
                });
                this.dispatchEvent(new CustomEvent('saved', {
                    detail: { type: this.activityType }
                }));
            }
        } catch (error) {
            this.showToast('エラー', error.body?.message || '保存に失敗しました', 'error');
        } finally {
            this.isSaving = false;
        }
    }

    validate() {
        if (this.activeTab === 'chatter') {
            if (!this.chatterBody.trim()) {
                this.showToast('入力エラー', '投稿内容を入力してください', 'warning');
                return false;
            }
            return true;
        }
        if (!this.activitySubject.trim()) {
            this.showToast('入力エラー', '件名を入力してください', 'warning');
            return false;
        }
        if (this.activityType === 'event' && !this.actionStartDateTime) {
            this.showToast('入力エラー', '開始日時を入力してください', 'warning');
            return false;
        }
        if (this.activityType === 'event' && !this.actionEndDateTime) {
            this.showToast('入力エラー', '終了日時を入力してください', 'warning');
            return false;
        }
        return true;
    }

    handleClose() {
        this.dispatchEvent(new CustomEvent('close'));
    }

    showToast(title, message, variant) {
        this.dispatchEvent(new ShowToastEvent({ title, message, variant }));
    }
}
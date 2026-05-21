public with sharing class OpportunityQuickLoggerController {

    // ==================== 商談一覧取得 ====================
    @AuraEnabled(cacheable=true)
    public static List<Opportunity> getOpportunities() {
        return [
            SELECT
                Id,
                Name,
                StageName,
                Amount,
                CloseDate,
                OwnerId,
                Owner.Name,
                AccountId,
                Account.Name
            FROM Opportunity
            WHERE IsClosed = false
            ORDER BY CloseDate ASC NULLS LAST
            LIMIT 200
        ];
    }

    // ==================== 活動（行動/ToDo/Event）保存 ====================
    @AuraEnabled
    public static void saveActivity(
        String opportunityId,
        String activityType,
        String subject,
        String comment,
        String startDateTime,
        String endDateTime,
        String subType,
        String dueDate,
        String priority
    ) {
        // 行動（カレンダー登録）→ Event
        if (activityType == 'event') {
            Event ev = new Event();
            ev.WhatId = opportunityId;
            ev.Subject = subject;
            ev.Description = comment;
            ev.OwnerId = UserInfo.getUserId();
            ev.StartDateTime = startDateTime != null
                ? Datetime.valueOf(startDateTime.replace('T', ' '))
                : Datetime.now();
            ev.EndDateTime = endDateTime != null
                ? Datetime.valueOf(endDateTime.replace('T', ' '))
                : Datetime.now().addHours(1);
            insert ev;
            return;
        }

        // 活動の記録 / ToDo → Task
        Task t = new Task();
        t.WhatId = opportunityId;
        t.Subject = subject;
        t.Description = comment;
        t.OwnerId = UserInfo.getUserId();

        if (activityType == 'action') {
            t.Status = 'Completed';
            t.Priority = 'Normal';
            t.Type = subType != null ? subType : 'Call';
            t.TaskSubtype = 'Call';  // ← これを追加
            t.ActivityDate = dueDate != null
                ? Date.valueOf(dueDate)
                : Date.today();
        } else {
            // ToDo
            t.Status = 'Not Started';
            t.Priority = priority != null ? priority : 'Normal';
            t.ActivityDate = dueDate != null
                ? Date.valueOf(dueDate)
                : Date.today().addDays(7);
        }

        insert t;
    }

    // ==================== Chatter 投稿 ====================
    @AuraEnabled
    public static void saveChatterPost(
        String opportunityId,
        String body
    ) {
        ConnectApi.FeedItemInput input = new ConnectApi.FeedItemInput();
        input.subjectId = opportunityId;

        ConnectApi.TextSegmentInput textSegment = new ConnectApi.TextSegmentInput();
        textSegment.text = body;

        ConnectApi.MessageBodyInput messageBody = new ConnectApi.MessageBodyInput();
        messageBody.messageSegments = new List<ConnectApi.MessageSegmentInput>{ textSegment };
        input.body = messageBody;

        ConnectApi.ChatterFeeds.postFeedElement(Network.getNetworkId(), input);
    }
}
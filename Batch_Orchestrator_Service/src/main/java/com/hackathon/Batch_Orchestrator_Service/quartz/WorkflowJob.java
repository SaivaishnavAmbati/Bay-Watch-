package com.hackathon.Batch_Orchestrator_Service.quartz;


import com.hackathon.Batch_Orchestrator_Service.service.OrchestratorService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.quartz.Job;
import org.quartz.JobExecutionContext;
import org.quartz.JobExecutionException;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class WorkflowJob implements Job {

    private final OrchestratorService orchestratorService;

    @Override
    public void execute(JobExecutionContext context) throws JobExecutionException {
        log.info("Executing WorkflowJob from Quartz...");
        String jobName = context.getJobDetail().getJobDataMap().getString("jobName");
        String parameters = context.getJobDetail().getJobDataMap().getString("parameters");

        try {
            orchestratorService.triggerJob(jobName, parameters);
        } catch (Exception e) {
            log.error("Failed to trigger job {} via Quartz", jobName, e);
            throw new JobExecutionException(e);
        }
    }
}

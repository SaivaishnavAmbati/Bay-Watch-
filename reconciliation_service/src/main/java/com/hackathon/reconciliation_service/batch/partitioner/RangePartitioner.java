package com.hackathon.reconciliation_service.batch.partitioner;

import org.springframework.batch.core.partition.support.Partitioner;
import org.springframework.batch.item.ExecutionContext;

import java.util.HashMap;
import java.util.Map;

public class RangePartitioner implements Partitioner {

    @Override
    public Map<String, ExecutionContext> partition(int gridSize) {
        Map<String, ExecutionContext> result = new HashMap<>();
        
        // Simulating 4 partitions for demonstration (e.g. ranges of IDs)
        // In a real scenario, query the min and max ID from the database and divide by gridSize.
        int range = 10000;
        int fromId = 1;
        int toId = range;
        
        for (int i = 1; i <= gridSize; i++) {
            ExecutionContext value = new ExecutionContext();
            value.putInt("minId", fromId);
            value.putInt("maxId", toId);
            value.putString("name", "Thread" + i);
            
            result.put("partition" + i, value);
            
            fromId = toId + 1;
            toId += range;
        }
        return result;
    }
}
